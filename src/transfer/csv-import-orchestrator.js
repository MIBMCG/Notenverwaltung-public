import {
  parseSemicolonCsv,
  validateCsvTransferHeader,
  normalizeCsvDate,
  decodeCsvTransferFields
} from './csv-format.js';
import {
  parseCsvTransferContextFields,
  validateCsvCourseContextConsistency,
  csvCourseContextMatches,
  comparableStudentBirthDate,
  validateCsvStudentIdentity,
  findCompatibleCsvStudent
} from './csv-import-rules.js';
import { createInitialAssessmentsForCourse } from '../domain/initial-assessments.js';
import { getSettingsForCourse } from '../domain/course-settings.js';
import { resolveAssessmentTermFromDateValue } from '../domain/terms.js';

function completeCreatedStudent(student, values) {
  if (!student.lastName && values.lastName) student.lastName = values.lastName;
  if (!student.firstName && values.firstName) student.firstName = values.firstName;
  if (!student.birthDate && values.birthDate) student.birthDate = values.birthDate;
  if (!student.homeClass && values.homeClass) student.homeClass = values.homeClass;
}

export function createCsvImportOrchestrator({ DomainModel, now = () => new Date() }) {
  function prepareCsvImport(csvText, baseState, { excludeStartLines = [] } = {}) {
    if (typeof csvText !== 'string') return { errorMessage: 'CSV-Inhalt ist ungültig.' };

    const rows = parseSemicolonCsv(csvText.replace(/^\uFEFF/, ''));
    if (rows.length <= 1) return { errorMessage: 'Die CSV-Datei enthält keine Datenzeilen.' };

    const actualHeader = rows[0].fields.map(value => String(value || '').trim());
    let transferHeader;
    try {
      transferHeader = validateCsvTransferHeader(actualHeader);
    } catch (error) {
      return { errorMessage: 'CSV-Import abgebrochen: ' + error.message };
    }

    const excludedLines = new Set(excludeStartLines);
    const skippedStartLines = [];
    const dataLines = rows.slice(1).filter(row => {
      if (!excludedLines.has(row.line)) return true;
      skippedStartLines.push(row.line);
      return false;
    });
    const appliedStartLines = dataLines.map(row => row.line);
    const errors = [];
    const decodedRows = new Map();
    const rowDecodeErrors = new Map();
    let legacyFormulaProtectionHint = false;
    for (const row of dataLines) {
      const rawFields = Array.isArray(row.fields) ? row.fields : [];
      if (rawFields.length !== transferHeader.columnCount) {
        // Preserve the legacy row path, but never let malformed 14-column rows
        // contribute identity data before their fatal shape error is collected.
        decodedRows.set(row, transferHeader.columnCount === 14 ? null : rawFields);
        continue;
      }
      try {
        const fields = decodeCsvTransferFields(rawFields, transferHeader.columnCount);
        decodedRows.set(row, fields);
        if (transferHeader.columnCount !== 14 && fields.some(value => /^'[\t ]*[=+\-@]/.test(String(value ?? '')))) {
          legacyFormulaProtectionHint = true;
        }
      } catch (error) {
        decodedRows.set(row, null);
        rowDecodeErrors.set(row, error);
      }
    }

    const importCandidate = DomainModel.ensureStateShape(JSON.parse(JSON.stringify(baseState)));
    const norm = value => (value || '').trim();
    const normLower = value => norm(value).toLowerCase();
    const hasSeparateHomeClass = transferHeader.columnCount >= 13;
    const readHomeClass = parts => norm(parts[hasSeparateHomeClass ? 12 : 3]);

    const csvCourseDefaults = new Map();
    const csvStudentIdentities = new Map();
    for (const row of dataLines) {
      const parts = decodedRows.get(row);
      if (!Array.isArray(parts)) continue;
      const courseKey = normLower(parts[0]);
      if (courseKey && row.fields.length === transferHeader.columnCount) {
        // Only unambiguous course fields can fill blanks. Never infer a
        // person's home class or Q4 flag from another enrollment.
        const defaults = csvCourseDefaults.get(courseKey) || [];
        for (const index of [1, 2, 3, 8, 9, 10]) {
          if (!norm(parts[index])) continue;
          // Match the subject like the explicit course ID check, keeping its original spelling.
          const normalize = index === 2 ? normLower : norm;
          if (defaults[index] === undefined) defaults[index] = parts[index];
          else if (normalize(defaults[index]) !== normalize(parts[index])) defaults[index] = null;
        }
        csvCourseDefaults.set(courseKey, defaults);
      }
      const csvStudentKey = norm(parts[4]);
      if (!csvStudentKey) continue;
      const incoming = {
        lastName: norm(parts[5]),
        firstName: norm(parts[6]),
        birthDate: normalizeCsvDate(norm(parts[7])) || '',
        displayLastName: transferHeader.columnCount === 14 ? String(parts[5] ?? '') : norm(parts[5]),
        displayFirstName: transferHeader.columnCount === 14 ? String(parts[6] ?? '') : norm(parts[6])
      };
      const consolidated = csvStudentIdentities.get(csvStudentKey) || {
        lastName: '', firstName: '', birthDate: '', displayLastName: '', displayFirstName: '',
        incompleteName: false, homeClasses: new Set()
      };
      if (!incoming.lastName || !incoming.firstName) consolidated.incompleteName = true;
      const homeClass = readHomeClass(parts);
      if (homeClass) consolidated.homeClasses.add(homeClass);
      for (const key of ['lastName', 'firstName', 'birthDate']) {
        if (!consolidated[key] && incoming[key]) consolidated[key] = incoming[key];
      }
      for (const key of ['lastName', 'firstName']) {
        const displayKey = key === 'lastName' ? 'displayLastName' : 'displayFirstName';
        if (!consolidated[displayKey] && incoming[key]) consolidated[displayKey] = incoming[displayKey];
      }
      csvStudentIdentities.set(csvStudentKey, consolidated);
    }

    // Reserve existing IDs before considering names so row order cannot assign
    // the same unkeyed local person to two different external identities.
    const initialStudents = importCandidate.students.slice();
    const studentsById = new Map(initialStudents.map(student => [student.id, student]));
    const legacyStudents = initialStudents.filter(student => !student.importKey && !csvStudentIdentities.has(student.id));
    const identityKey = student => JSON.stringify([normLower(student.lastName), normLower(student.firstName), comparableStudentBirthDate(student.birthDate)]);
    const collect = (map, key, item) => {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    };
    const byExplicitId = new Map();
    const legacyExact = new Map();
    const csvKeysByIdentity = new Map();
    const peopleByIdentity = new Map();
    for (const student of initialStudents) {
      collect(byExplicitId, student.id, student);
      if (student.importKey && student.importKey !== student.id) collect(byExplicitId, student.importKey, student);
      collect(peopleByIdentity, identityKey(student), student);
    }
    for (const student of legacyStudents) collect(legacyExact, identityKey(student), student);
    const matchesByKey = new Map();
    const claimedIds = new Map();
    for (const [key, identity] of csvStudentIdentities) {
      // Without a name, only an explicit ID can establish a match. Empty
      // fields alone would be compatible with every unkeyed local student.
      if (!identity.lastName && !identity.firstName && !byExplicitId.has(key)) continue;
      // Only incomplete identities need a class inferred across accepted rows.
      // Conflicting course classes remain specific to their enrollments.
      if (identity.incompleteName) {
        identity.homeClass = identity.homeClasses.size === 1 ? [...identity.homeClasses][0] : '';
      }
      const signature = identityKey(identity);
      collect(csvKeysByIdentity, signature, key);
      const exact = byExplicitId.get(key) || legacyExact.get(signature);
      const match = exact
        ? { studentId: exact[0].id, ambiguous: exact.length > 1 }
        : findCompatibleCsvStudent(legacyStudents, identity);
      matchesByKey.set(key, match);
      if (!match.studentId) continue;
      const previous = claimedIds.get(match.studentId);
      if (previous) {
        previous.ambiguous = true;
        match.ambiguous = true;
      }
      claimedIds.set(match.studentId, match);
    }

    const explicitCourseIndex = new Map();
    const registerUniqueCourseKey = (index, key, courseId) => {
      if (!index.has(key)) index.set(key, courseId);
      else if (index.get(key) !== courseId) index.set(key, null);
    };
    for (const course of DomainModel.listActiveCourses(importCandidate)) {
      registerUniqueCourseKey(explicitCourseIndex, 'id:' + normLower(String(course.id)), course.id);
      if (course.importKey) {
        const idKey = 'id:' + normLower(String(course.importKey));
        registerUniqueCourseKey(explicitCourseIndex, idKey, course.id);
      }
    }

    const csvStudentMap = new Map();
    let createdCourses = 0;
    let createdStudents = 0;
    let createdEnrollments = 0;
    const createdStudentIds = new Set();
    const createdWithoutId = [];
    const createdEnrollmentKeys = new Set();
    const csvCourseContexts = new Map();
    const csvEnrollmentClasses = new Map();
    const csvEnrollmentWrittenFlags = new Map();
    const writtenExamChanges = [];

    for (const row of dataLines) {
      const lineNum = row.line;
      const rawParts = Array.isArray(row.fields) ? row.fields : [];
      const errorsBeforeRow = errors.length;
      if (rawParts.length !== transferHeader.columnCount) {
        errors.push({ line: lineNum, issues: ['Die Spaltenanzahl passt nicht zur Kopfzeile; erwartet werden ' + transferHeader.columnCount + ' Spalten.'], fatal: true });
        if (transferHeader.columnCount === 14) continue;
      }
      if (rowDecodeErrors.has(row)) {
        errors.push({ line: lineNum, issues: [rowDecodeErrors.get(row).message], fatal: true });
        continue;
      }
      const parts = decodedRows.get(row);
      if (!Array.isArray(parts) || parts.every(part => norm(part) === '')) continue;

      const csvCourseKey = norm(parts[0]);
      const defaults = csvCourseDefaults.get(normLower(csvCourseKey));
      const courseField = index => norm(parts[index]) ? parts[index] : defaults?.[index] ?? parts[index];
      const courseName = transferHeader.columnCount === 14 ? String(courseField(1) ?? '') : norm(courseField(1));
      const normalizedCourseName = norm(courseName);
      const subject = norm(courseField(2));
      const classLabel = norm(courseField(3));
      const csvStudentKey = norm(parts[4]);
      const lastName = transferHeader.columnCount === 14 ? String(parts[5] ?? '') : norm(parts[5]);
      const firstName = transferHeader.columnCount === 14 ? String(parts[6] ?? '') : norm(parts[6]);
      const normalizedLastName = norm(lastName);
      const normalizedFirstName = norm(firstName);
      const birthDateRaw = norm(parts[7]);
      const birthDate = normalizeCsvDate(birthDateRaw);
      const enrollmentClass = readHomeClass(parts);
      const csvContext = parseCsvTransferContextFields([courseField(8), courseField(9), courseField(10), parts[11]]);
      const csvContextKey = csvCourseKey ? 'id:' + normLower(csvCourseKey) :
        JSON.stringify([normLower(courseName), normLower(subject), hasSeparateHomeClass ? normLower(classLabel) : '']);
      const contextIssues = csvContext.issues.concat(
        validateCsvCourseContextConsistency(csvCourseContexts, csvContextKey, csvContext)
      );
      if (contextIssues.length > 0) {
        errors.push({ line: lineNum, issues: contextIssues.map(issue => 'Ungültiger CSV-Kurskontext: ' + issue), fatal: true });
      }
      if (birthDateRaw && !(typeof birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(birthDate))) {
        errors.push({ line: lineNum, issues: ['Ungültiges Geburtsdatum; erwartet wird YYYY-MM-DD oder DD.MM.YYYY.'], fatal: true });
      }
      const hasStudentData = Boolean(csvStudentKey || normalizedLastName || normalizedFirstName);
      if (!normalizedCourseName && !hasStudentData) continue;
      if (rawParts.length !== transferHeader.columnCount || contextIssues.length > 0) continue;

      let courseId = null;
      if (csvCourseKey) {
        const idKey = 'id:' + normLower(csvCourseKey);
        if (explicitCourseIndex.has(idKey)) {
          courseId = explicitCourseIndex.get(idKey);
          if (!courseId) {
            errors.push({ line: lineNum, issues: ['Die explizite KursID ist mehreren vorhandenen Kursen zugeordnet.'], fatal: true });
            continue;
          }
        }
      }
      const schemaExplicit = transferHeader.columnCount >= 9 && !!norm(courseField(8));
      if (csvCourseKey && courseId) {
        const resolvedCourse = importCandidate.courses.find(item => item.id === courseId);
        if (subject && normLower(resolvedCourse && resolvedCourse.subject) !== normLower(subject)) {
          errors.push({ line: lineNum, issues: ['Ungültige CSV-Kursidentität: Die Fachangabe widerspricht der expliziten KursID.'], fatal: true });
          continue;
        }
        if (schemaExplicit && resolvedCourse && resolvedCourse.schemaMode !== csvContext.schemaMode) {
          errors.push({ line: lineNum, issues: ['Ungültige CSV-Kursidentität: Das Schema widerspricht der expliziten KursID.'], fatal: true });
          continue;
        }
      }

      if (!csvCourseKey && normalizedCourseName) {
        let candidates = DomainModel.listActiveCourses(importCandidate).filter(course =>
          normLower(course.name) === normLower(courseName) && normLower(course.subject) === normLower(subject)
        );
        if (schemaExplicit) {
          candidates = candidates.filter(course => course.schemaMode === csvContext.schemaMode);
        }
        if (csvContext.contextProvided) {
          candidates = candidates.filter(course => csvCourseContextMatches(course, csvContext));
        }
        if (hasSeparateHomeClass || classLabel) {
          const sameClass = candidates.filter(course => normLower(course.classLabel) === normLower(classLabel));
          if (hasSeparateHomeClass || sameClass.length > 0) candidates = sameClass;
        }
        if (candidates.length === 1) {
          courseId = candidates[0].id;
        } else if (candidates.length > 1) {
          errors.push({ line: lineNum, issues: ['Ungültige CSV-Kursidentität: Mehrere passende Kurse für den ID-freien Namensabgleich.'], fatal: true });
          continue;
        }
      }

      if (!courseId && normalizedCourseName) {
        const course = DomainModel.createCourse({
          name: courseName,
          subject,
          classLabel,
          schemaMode: csvContext.schemaMode,
          weightTemplateId: null,
          upperSecContext: csvContext.upperSecContext,
          importKey: csvCourseKey || null
        });
        DomainModel.addCourseToState(importCandidate, course);
        const initialTerm = resolveAssessmentTermFromDateValue(now(), course, getSettingsForCourse(course, importCandidate));
        createInitialAssessmentsForCourse(DomainModel, importCandidate, course, initialTerm);
        courseId = course.id;
        if (csvCourseKey) {
          registerUniqueCourseKey(explicitCourseIndex, 'id:' + normLower(csvCourseKey), courseId);
        }
        createdCourses++;
      }

      if (courseId) {
        const resolvedCourse = importCandidate.courses.find(item => item.id === courseId);
        if (!csvCourseContextMatches(resolvedCourse, csvContext)) {
          errors.push({ line: lineNum, issues: ['Ungültiger CSV-Kurskontext: Der Kurskontext widerspricht dem bereits vorhandenen Kurs.'], fatal: true });
          continue;
        }
      }

      let studentId = null;
      let pendingCreatedStudentUpdate = null;
      const consolidatedIdentity = csvStudentIdentities.get(csvStudentKey) || {};
      const homeClass = consolidatedIdentity.homeClass ?? enrollmentClass;
      if (csvStudentKey) {
        const identityConflicts = validateCsvStudentIdentity(consolidatedIdentity, { lastName, firstName, birthDate });
        if (identityConflicts.length > 0) {
          errors.push({
            line: lineNum,
            issues: ['Ungültige CSV-Schüleridentität: Dieselbe SchuelerID enthält widersprüchliche Identitätsfelder (' + identityConflicts.join(', ') + ').'],
            fatal: true
          });
          continue;
        }
        if (!matchesByKey.has(csvStudentKey)) {
          errors.push({ line: lineNum, issues: ['Die SchuelerID kann ohne Namen nicht zugeordnet werden. Die Anmeldung entfällt.'] });
          continue;
        }
      }
      const canCreateStudent = errors.length === errorsBeforeRow &&
        (normalizedLastName || consolidatedIdentity.lastName) && (normalizedFirstName || consolidatedIdentity.firstName);
      if (hasStudentData && (!normalizedLastName || !normalizedFirstName)) {
        errors.push({ line: lineNum, issues: ['Vorname oder Nachname fehlt.'] });
      }
      if (csvStudentKey && csvStudentMap.has(csvStudentKey)) {
        studentId = csvStudentMap.get(csvStudentKey);
        pendingCreatedStudentUpdate = { lastName, firstName, birthDate: birthDate || '', homeClass };
      } else if (hasStudentData) {
        const matchingLastName = consolidatedIdentity.lastName || lastName;
        const matchingFirstName = consolidatedIdentity.firstName || firstName;
        const matchingBirthDate = consolidatedIdentity.birthDate || birthDate || '';
        const identity = { lastName: matchingLastName, firstName: matchingFirstName, birthDate: matchingBirthDate };
        const signature = identityKey(identity);
        const known = matchesByKey.get(csvStudentKey);
        const matches = known && (known.studentId || known.ambiguous) ? known : findCompatibleCsvStudent(
          csvStudentKey ? createdWithoutId.filter(student => !student.importKey) : peopleByIdentity.get(signature), identity
        );
        if (matches.ambiguous || (!csvStudentKey && csvKeysByIdentity.get(signature)?.length > 1)) {
          errors.push({ line: lineNum, issues: ['Ungültige CSV-Schüleridentität: Keine eindeutige Zuordnung bei mehreren Kennungen oder mehreren vorhandenen Personen.'], fatal: true });
          continue;
        }
        studentId = matches.studentId;
        const matchedStudent = studentsById.get(studentId);
        if (matchedStudent && validateCsvStudentIdentity(matchedStudent, identity).length) {
          errors.push({ line: lineNum, issues: ['Ungültige CSV-Schüleridentität: Die Identitätsfelder widersprechen der vorhandenen SchuelerID.'], fatal: true });
          continue;
        }
        if (!studentId && canCreateStudent) {
          const student = DomainModel.createStudent({
            lastName: transferHeader.columnCount === 14
              ? (consolidatedIdentity.displayLastName || lastName)
              : matchingLastName,
            firstName: transferHeader.columnCount === 14
              ? (consolidatedIdentity.displayFirstName || firstName)
              : matchingFirstName,
            birthDate: matchingBirthDate || null,
            homeClass
          });
          DomainModel.addStudentToState(importCandidate, student);
          if (csvStudentKey) student.importKey = csvStudentKey;
          else createdWithoutId.push(student);
          collect(peopleByIdentity, signature, student);
          studentId = student.id;
          studentsById.set(studentId, student);
          createdStudents++;
          createdStudentIds.add(studentId);
        }
        if (csvStudentKey && studentId) {
          csvStudentMap.set(csvStudentKey, studentId);
          if (matchedStudent && !matchedStudent.importKey && matchedStudent.id !== csvStudentKey) matchedStudent.importKey = csvStudentKey;
          if (matchedStudent) pendingCreatedStudentUpdate = { ...identity, homeClass };
        }
      }

      if (courseId && studentId) {
        const enrollmentKey = JSON.stringify([courseId, studentId]);
        if (consolidatedIdentity.incompleteName && enrollmentClass) {
          const previousClass = csvEnrollmentClasses.get(enrollmentKey);
          if (previousClass && previousClass !== enrollmentClass) {
            errors.push({ line: lineNum, issues: ['Widersprüchliche Angaben zur Stammklasse für dieselbe Einschreibung.'], fatal: true });
            continue;
          }
          csvEnrollmentClasses.set(enrollmentKey, enrollmentClass);
        }
        let writtenFlagConflict = false;
        if (csvContext.writtenExamSubjectQ4Specified) {
          if (csvEnrollmentWrittenFlags.has(enrollmentKey) && csvEnrollmentWrittenFlags.get(enrollmentKey) !== csvContext.writtenExamSubjectQ4) {
            errors.push({ line: lineNum, issues: ['Ungültiger CSV-Kurskontext: Widersprüchliche Angaben zum 3. Pruefungsfach für dieselbe Einschreibung.'], fatal: true });
            writtenFlagConflict = true;
          } else if (!csvEnrollmentWrittenFlags.has(enrollmentKey)) {
            const to = csvContext.writtenExamSubjectQ4;
            csvEnrollmentWrittenFlags.set(enrollmentKey, to);
            const original = DomainModel.findEnrollment(baseState, courseId, studentId);
            const from = original?.writtenExamSubjectQ4 === true;
            if (original && from !== to) writtenExamChanges.push({ courseId, studentId, from, to });
          }
        }
        const enrollmentCreated = DomainModel.enrollStudentInCourse(importCandidate, courseId, studentId, null, enrollmentClass);
        if (csvContext.writtenExamSubjectQ4Specified && !writtenFlagConflict) {
          DomainModel.setWrittenExamSubjectQ4(importCandidate, courseId, studentId, csvContext.writtenExamSubjectQ4);
        }
        if (enrollmentCreated) {
          createdEnrollments++;
          createdEnrollmentKeys.add(enrollmentKey);
        } else if (consolidatedIdentity.incompleteName && enrollmentClass && createdEnrollmentKeys.has(enrollmentKey)) {
          DomainModel.findEnrollment(importCandidate, courseId, studentId).homeClassAtEnrollment = enrollmentClass;
        }
      } else if (studentId && !courseId) {
        errors.push({ line: lineNum, issues: ['Kein Kurs ermittelt oder angegeben; die Person wurde nicht eingeschrieben.'] });
      }

      if (pendingCreatedStudentUpdate && createdStudentIds.has(studentId) && errors.length === errorsBeforeRow) {
        const student = studentsById.get(studentId);
        const before = identityKey(student);
        completeCreatedStudent(student, pendingCreatedStudentUpdate);
        const after = identityKey(student);
        if (before !== after) {
          peopleByIdentity.set(before, peopleByIdentity.get(before).filter(item => item !== student));
          collect(peopleByIdentity, after, student);
        }
        if (!consolidatedIdentity.incompleteName && courseId && student.homeClass &&
            createdEnrollmentKeys.has(JSON.stringify([courseId, studentId]))) {
          DomainModel.findEnrollment(importCandidate, courseId, studentId).homeClassAtEnrollment = student.homeClass;
        }
      }

    }

    return {
      importCandidate,
      transferHeader,
      errors,
      createdCourses,
      createdStudents,
      createdEnrollments,
      writtenExamChanges,
      legacyFormulaProtectionHint,
      skippedStartLines,
      appliedStartLines
    };
  }

  return { prepareCsvImport };
}
