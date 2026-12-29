import {
  SCHEMA_MODES,
  UPPERSEC_COURSE_TYPES,
  SCORE_STATUS,
  resolveCategoryPart,
  RECOMMENDED_WEIGHT_TEMPLATE_IDS,
  STANDARD_GRADE_LABELS,
  createDefaultGradeMapping
} from './state.js';
import {
  resolveQualificationPhase,
  findEnrollment,
  resolveUpperSecWrittenCategoryId,
  listEnrollmentsForCourse
} from './courses.js';
import { parseAssessmentDateValue, resolveAssessmentTermFromDateValue, resolveGradingResultScope } from './terms.js';
import { parseDecimalInput } from '../formatting/numbers.js';

const UPPERSEC_POINTS_TO_GRADE = Object.freeze({
  15: '1+', 14: '1', 13: '1-',
  12: '2+', 11: '2', 10: '2-',
  9: '3+', 8: '3', 7: '3-',
  6: '4+', 5: '4', 4: '4-',
  3: '5+', 2: '5', 1: '5-', 0: '6'
});

export function parseGradeLabel(label, mapping) {
  if (label === null || label === undefined) return null;
  const trimmed = String(label).trim();
  if (!trimmed) return null;

  if (trimmed === '6+' || trimmed === '6-') return null;

  if (mapping && Object.prototype.hasOwnProperty.call(mapping, trimmed)) {
    const value = mapping[trimmed];
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
      ? value
      : null;
  }

  if (!STANDARD_GRADE_LABELS.includes(trimmed)) return null;
  const standardMapping = createDefaultGradeMapping();
  return standardMapping[trimmed];
}

export function parseGradeMappingInput(rawValue) {
  const value = parseDecimalInput(rawValue);
  return value !== null && value >= 0 ? value : null;
}

export function parseUpperSecPoints(label) {
  if (label === null || label === undefined) return null;
  const trimmed = String(label).trim();
  if (!trimmed) return null;

  if (!/^\d+$/.test(trimmed)) return null;
  const val = parseInt(trimmed, 10);
  if (!Number.isFinite(val)) return null;
  if (val < 0 || val > 15) return null;
  return val;
}

export function isValidRawForCourse(raw, course, settings) {
  if (raw === null || raw === undefined) return false;
  const s = String(raw).trim();
  if (!s) return false;

  if (!course || course.schemaMode === SCHEMA_MODES.GRADES) {
    const mapping = settings && settings.gradeMapping;
    return parseGradeLabel(s, mapping) !== null;
  }

  if (course.schemaMode === SCHEMA_MODES.UPPERSEC) {
    if (!/^\d+$/.test(s)) return false;
    const n = Number(s);
    if (!Number.isFinite(n)) return false;
    return n >= 0 && n <= 15;
  }

  return false;
}

export function getNumericScoreForEntry(scoreEntry, course, settings) {
  if (!scoreEntry) return null;
  if (scoreEntry.status !== SCORE_STATUS.VALID) return null;

  if (course.schemaMode === SCHEMA_MODES.GRADES) {
    const mapping = settings.gradeMapping || {};
    return parseGradeLabel(scoreEntry.valueRaw, mapping);
  }

  if (course.schemaMode === SCHEMA_MODES.UPPERSEC) {
    if (typeof scoreEntry.valueNumeric === 'number') {
      if (Number.isInteger(scoreEntry.valueNumeric) && scoreEntry.valueNumeric >= 0 && scoreEntry.valueNumeric <= 15) {
        return scoreEntry.valueNumeric;
      }
    }
    return parseUpperSecPoints(scoreEntry.valueRaw);
  }

  return null;
}

export function getUpperSecGradeLabel(points) {
  return Number.isInteger(points) && Object.prototype.hasOwnProperty.call(UPPERSEC_POINTS_TO_GRADE, points)
    ? UPPERSEC_POINTS_TO_GRADE[points]
    : null;
}

export function validatePercentageThresholds(scale, thresholds, fallbackLabel) {
  let previous = null;
  let previousLabel = null;
  for (const item of scale || []) {
    if (!item || item.label === fallbackLabel) continue;
    const rawValue = thresholds && thresholds[item.label];
    const value = Number(rawValue);
    if (rawValue === null || rawValue === undefined || rawValue === '' || !Number.isFinite(value) || value < 0 || value > 100) {
      return {
        ok: false,
        message: `Die Prozentgrenze für ${item.label} muss eine Zahl zwischen 0 und 100 sein.`
      };
    }
    if (previous !== null && value >= previous) {
      return {
        ok: false,
        message: `Die Prozentgrenze für ${item.label} muss kleiner als die Grenze für ${previousLabel} sein; doppelte oder nicht monotone Grenzen sind nicht zulässig.`
      };
    }
    previous = value;
    previousLabel = item.label;
  }
  if (fallbackLabel !== null && fallbackLabel !== undefined) {
    const fallbackRaw = thresholds && thresholds[fallbackLabel];
    const fallbackValue = Number(fallbackRaw);
    if (fallbackRaw === null || fallbackRaw === undefined || fallbackRaw === '' || !Number.isFinite(fallbackValue) || fallbackValue < 0 || fallbackValue > 100) {
      return {
        ok: false,
        message: `Die Prozentgrenze für ${fallbackLabel} muss eine Zahl zwischen 0 und 100 sein.`
      };
    }
    if (previous !== null && fallbackValue >= previous) {
      return {
        ok: false,
        message: `Die Prozentgrenze für ${fallbackLabel} muss kleiner als die Grenze für ${previousLabel} sein; doppelte oder nicht monotone Grenzen sind nicht zulässig.`
      };
    }
  }
  return { ok: true, message: '' };
}

export function usesSubcategoryWeights(category, categoryAssessments) {
  if (!Array.isArray(category?.subcategories) || !category.subcategories.length) return false;
  const weights = new Map(category.subcategories.map(sub => [sub.id, Number(sub.weightPercent)]));
  return categoryAssessments.every(assessment => {
    const weight = weights.get(assessment.subcategoryId);
    return Number.isFinite(weight) && weight > 0;
  });
}

export function isAssessmentNotScheduledForStudent(course, assessment, studentId, settings, evaluationTerm = null) {
  if (course?.schemaMode !== SCHEMA_MODES.UPPERSEC || !assessment || !studentId) return false;
  const term = evaluationTerm || assessment.term || resolveAssessmentTermFromDateValue(
    parseAssessmentDateValue(assessment.date), course, settings
  );
  if (resolveQualificationPhase(course, term) !== 'Q4') return false;
  const writtenId = resolveUpperSecWrittenCategoryId(settings, course);
  const category = settings.categories?.find(item => item.id === assessment.categoryId);
  return !!category && resolveCategoryPart(category, writtenId) === 'ST' &&
    course.upperSecContext.courseType === UPPERSEC_COURSE_TYPES.BASIC &&
    findEnrollment(course, studentId)?.writtenExamSubjectQ4 !== true;
}

// Compensate for lost low bits when many decimal weights accumulate near a half.
function compensatedSum() {
  let total = 0;
  let correction = 0;
  return {
    add(value) {
      const next = total + value;
      correction += Math.abs(total) >= Math.abs(value)
        ? (total - next) + value
        : (value - next) + total;
      total = next;
    },
    value() { return total + correction; }
  };
}

function weightedMean() {
  const values = compensatedSum();
  const weights = compensatedSum();
  return {
    add(value, weight) {
      if (!Number.isFinite(value) || !Number.isFinite(weight) || weight <= 0) return;
      values.add(value * weight);
      weights.add(weight);
    },
    value() { return weights.value() > 0 ? values.value() / weights.value() : null; }
  };
}

export function computeCategoryAverage(assessments, course, studentId, categoryId, settings, evaluationTerm = null) {
  const category = (settings.categories || []).find(c => c.id === categoryId);
  const categoryAssessments = assessments.filter(assessment =>
    assessment.categoryId === categoryId &&
    !isAssessmentNotScheduledForStudent(course, assessment, studentId, settings, evaluationTerm)
  );

  function computeFlatAverage(items) {
    const mean = weightedMean();
    for (const assessment of items) {
      const numeric = getNumericScoreForEntry(assessment.scores?.[studentId], course, settings);
      mean.add(numeric, Number(assessment.weight));
    }
    return mean.value();
  }

  if (!usesSubcategoryWeights(category, categoryAssessments)) return computeFlatAverage(categoryAssessments);
  const mean = weightedMean();
  for (const subcategory of category.subcategories) {
    const items = categoryAssessments.filter(item => item.subcategoryId === subcategory.id);
    mean.add(computeFlatAverage(items), Number(subcategory.weightPercent));
  }
  return mean.value();
}

function resolveSafeUpperSecTemplate(settings, course, templateId, expectedWrittenPercent) {
  const writtenCategoryId = resolveUpperSecWrittenCategoryId(settings, course);
  if (!writtenCategoryId) return null;
  const templates = Array.isArray(settings && settings.weightTemplates)
    ? settings.weightTemplates
    : [];
  const template = templates.find(item => item && item.id === templateId) || null;
  if (!template || !Array.isArray(template.items) || template.items.length < 2) return null;
  const categories = new Map((settings.categories || []).filter(Boolean).map(category => [category.id, category]));
  const seenCategoryIds = new Set();
  const sums = { AT: 0, ST: 0 };
  let includesExam = false;
  for (const item of template.items) {
    const categoryId = item && item.categoryId;
    const percent = Number(item && item.weightPercent);
    const category = categories.get(categoryId);
    if (!categoryId || seenCategoryIds.has(categoryId) ||
        !category || !Number.isFinite(percent) || percent < 0 || percent > 100) {
      return null;
    }
    seenCategoryIds.add(categoryId);
    if (category.active === false) continue;
    if (categoryId === writtenCategoryId && percent > 0) includesExam = true;
    sums[resolveCategoryPart(category, writtenCategoryId)] += percent;
  }
  if (!includesExam || !sums.AT) return null;
  if (standardSplit(template, writtenCategoryId)) return template;
  const tolerance = 0.01;
  return Math.abs(sums.ST - expectedWrittenPercent) <= tolerance &&
    Math.abs(sums.AT - (100 - expectedWrittenPercent)) <= tolerance
    ? template
    : null;
}

export function resolveUpperSecGradingContext(course, studentId, term, settings) {
  const qualificationPhase = resolveQualificationPhase(course, term);
  const context = course && course.upperSecContext;
  if (!course || course.schemaMode !== SCHEMA_MODES.UPPERSEC ||
      !context || !qualificationPhase || !context.courseType) {
    return {
      qualificationPhase,
      expectedExamCount: null,
      recommendedWrittenPercent: null,
      recommendedWeightTemplateId: null,
      status: 'needs-review',
      message: 'Sek-II-Kursart und Qualifikationsabschnitt muessen geprueft werden.',
      isWeightingDeviation: false
    };
  }

  if (context.courseType === UPPERSEC_COURSE_TYPES.OTHER) {
    return {
      qualificationPhase,
      expectedExamCount: null,
      recommendedWrittenPercent: null,
      recommendedWeightTemplateId: null,
      status: 'no-recommendation',
      message: 'Fuer diesen individuellen Kurs wird keine automatische Gewichtung empfohlen.',
      isWeightingDeviation: false
    };
  }

  let expectedExamCount = null;
  if (qualificationPhase === 'Q4') {
    if (context.courseType === UPPERSEC_COURSE_TYPES.ADVANCED) {
      expectedExamCount = 1;
    } else {
      if (!studentId) {
        return {
          qualificationPhase,
          expectedExamCount: null,
          recommendedWrittenPercent: null,
          recommendedWeightTemplateId: null,
          status: 'person-specific',
          message: 'Q4-Grundkurs: Die Klausurentscheidung ist personenspezifisch und wird in der Personenliste gepflegt.',
          isWeightingDeviation: false
        };
      }
      const enrollment = findEnrollment(course, studentId);
      expectedExamCount = enrollment && enrollment.writtenExamSubjectQ4 === true ? 1 : 0;
    }
  } else if (context.courseType === UPPERSEC_COURSE_TYPES.ADVANCED) {
    expectedExamCount = 2;
  } else if (context.courseType === UPPERSEC_COURSE_TYPES.BASIC) {
    expectedExamCount = 1;
  }

  if (expectedExamCount === 0) {
    const writtenCategoryId = resolveUpperSecWrittenCategoryId(settings, course);
    if (!writtenCategoryId && !settings?.categories?.some(category => resolveCategoryPart(category) === 'ST')) {
      return {
        qualificationPhase,
        expectedExamCount: 0,
        recommendedWrittenPercent: null,
        recommendedWeightTemplateId: null,
        status: 'not-applicable',
        message: 'Klausurkategorie ungeklärt. Es gilt die bestehende Kursgewichtung.',
        isWeightingDeviation: false
      };
    }
    return {
      qualificationPhase,
      expectedExamCount: 0,
      recommendedWrittenPercent: 0,
      recommendedWeightTemplateId: null,
      status: 'general-only',
      message: 'Q4: keine Klausur vorgesehen; bewertet wird nur der allgemeine Teil.',
      isWeightingDeviation: false
    };
  }

  const recommendedWrittenPercent = expectedExamCount === 2 ? 50 : 33.33;
  const candidateTemplateId = expectedExamCount === 2
    ? RECOMMENDED_WEIGHT_TEMPLATE_IDS.SEKII_TWO_EXAMS
    : RECOMMENDED_WEIGHT_TEMPLATE_IDS.SEKII_ONE_EXAM;
  const recommendedTemplate = resolveSafeUpperSecTemplate(
    settings,
    course,
    candidateTemplateId,
    recommendedWrittenPercent
  );
  const recommendedWeightTemplateId = recommendedTemplate ? candidateTemplateId : null;
  const status = recommendedTemplate ? 'recommendation' : 'not-applicable';
  const shares = resolvePartWeights(course, studentId, term, settings);
  const targetShare = expectedExamCount === 2 ? 1 / 2 : 1 / 3;
  return {
    qualificationPhase,
    expectedExamCount,
    recommendedWrittenPercent,
    recommendedWeightTemplateId,
    status,
    message: recommendedTemplate
      ? `Empfehlung: Klausurteil ${expectedExamCount === 2 ? '1/2' : '1/3'}.`
      : 'Empfehlung nicht automatisch anwendbar: Kategorienrollen und Vorlagengewichte entsprechen keinem sicheren Berliner Profil.',
    isWeightingDeviation: Math.abs(shares.ST / (shares.AT + shares.ST) - targetShare) > 0.0001
  };
}

export function resolveUpperSecAssessmentWarning(assessments, course, studentId, term, settings) {
  const gradingContext = resolveUpperSecGradingContext(course, studentId, term, settings);
  const context = course && course.upperSecContext;
  if (!context || context.courseType !== UPPERSEC_COURSE_TYPES.ADVANCED ||
      !['Q1', 'Q2', 'Q3'].includes(gradingContext.qualificationPhase)) {
    return null;
  }
  const writtenCategoryId = resolveUpperSecWrittenCategoryId(settings, course);
  if (!writtenCategoryId) return null;
  const writtenAssessments = (Array.isArray(assessments) ? assessments : []).filter(assessment =>
    assessment && assessment.categoryId === writtenCategoryId
  );
  if (writtenAssessments.length === 0) return null;
  const entries = writtenAssessments.map(assessment =>
    assessment.scores && assessment.scores[studentId]
  );
  const allMissedOrValidZero = entries.every(entry => entry && (
    entry.status === SCORE_STATUS.MISSING ||
    (entry.status === SCORE_STATUS.VALID &&
      typeof entry.valueNumeric === 'number' && entry.valueNumeric === 0)
  ));
  if (!allMissedOrValidZero) return null;
  return {
    code: 'lk-written-manual-decision',
    requiresManualDecision: true,
    message: 'Alle Klausuren wurden versäumt oder mit 0 Punkten bewertet. Eine manuelle fachliche Entscheidung ist erforderlich; Rechenwert und Festsetzung bleiben unverändert.'
  };
}

function selectedTemplate(course, settings) {
  if (!course?.weightTemplateId) return null;
  const template = settings?.weightTemplates?.find(item => item.id === course.weightTemplateId);
  return Array.isArray(template?.items) && template.items.length ? template : null;
}

// A preset identifies the split only while its original percentages are intact.
// The optional 10 % category can be disabled or deleted independently.
function standardSplit(template, writtenId) {
  const ids = RECOMMENDED_WEIGHT_TEMPLATE_IDS;
  const profileId = template.berlinProfileId || template.id;
  const third = profileId === ids.SEKII_ONE_EXAM;
  if (!third && profileId !== ids.SEKII_TWO_EXAMS && profileId !== ids.SEKI_EXAMPLE) return null;
  const written = template.items.find(item => item.categoryId === writtenId);
  if (Number(written?.weightPercent) !== (third ? 33.33 : 50)) return null;
  const rest = template.items.filter(item => item !== written && Number(item.weightPercent) !== 0)
    .map(item => Number(item.weightPercent));
  const main = third ? 56.67 : 40;
  if ((rest.length === 2 && rest.includes(10) && rest.includes(main)) ||
      (rest.length === 1 && [main, third ? 66.67 : 50].includes(rest[0]))) {
    return { AT: third ? 2 : 1, ST: 1 };
  }
  return null;
}

export function resolvePartWeights(course, studentId, term, settings) {
  const template = selectedTemplate(course, settings);
  const phase = resolveQualificationPhase(course, term);
  const type = course?.upperSecContext?.courseType;
  const basic = type === UPPERSEC_COURSE_TYPES.BASIC;
  const q4 = phase === 'Q4' && (type === UPPERSEC_COURSE_TYPES.ADVANCED || (basic && studentId));
  const generalOnly = q4 && basic && findEnrollment(course, studentId)?.writtenExamSubjectQ4 !== true;
  const writtenId = resolveUpperSecWrittenCategoryId(settings, course);
  const categories = (settings?.categories || []).filter(category => category && category.active !== false);
  const parts = new Map(categories.map(category => [category.id, resolveCategoryPart(
    category, course?.schemaMode === SCHEMA_MODES.UPPERSEC || !category.part ? writtenId : null
  )]));
  const items = template ? template.items : categories.map(category => ({
    categoryId: category.id, weightPercent: 1 / categories.length
  }));
  const weights = [];
  const sums = { AT: 0, ST: 0 };
  for (const item of items) {
    const part = parts.get(item.categoryId);
    if (!part || (generalOnly && part === 'ST')) continue;
    const weightPercent = Number(item.weightPercent);
    weights.push({ categoryId: item.categoryId, weightPercent, part });
    if (Number.isFinite(weightPercent) && weightPercent > 0) sums[part] += weightPercent;
  }

  if (q4) {
    // Q4 needs both applicable parts, even if a Q3 template omits one or
    // only its zero-weight categories have a usable mark for this student.
    const fallback = [];
    for (const [categoryId, part] of parts) {
      if (generalOnly && part === 'ST') continue;
      const existing = weights.find(item => item.categoryId === categoryId);
      if (!sums[part]) {
        if (existing) existing.weightPercent = 1;
        else weights.push({ categoryId, weightPercent: 1, part });
      } else if (!existing || existing.weightPercent === 0) {
        fallback.push({ categoryId, weightPercent: 1, part });
      }
    }
    return { weights, fallback, AT: 2, ST: generalOnly ? 0 : 1 };
  }
  if (!template) return { weights, AT: phase && basic ? 2 : 1, ST: 1 };
  const preset = standardSplit(template, writtenId);
  if (preset) return { weights, ...preset };
  // Do not approximate the fraction by multiplying the marks by 0.3333.
  if (Math.abs(sums.ST / (sums.AT + sums.ST) - 0.3333) < 1e-10) {
    return { weights, AT: 2, ST: 1 };
  }
  return { weights, ...sums };
}

export function resolveEffectiveCategoryWeights(course, studentId, term, settings) {
  return resolvePartWeights(course, studentId, term, settings).weights.map(
    ({ categoryId, weightPercent }) => ({ categoryId, weightPercent })
  );
}

export function computePartGrades(assessments, course, studentId, settings, term = null, options = {}) {
  const profile = resolvePartWeights(course, studentId, term, settings);
  const upper = course?.schemaMode === SCHEMA_MODES.UPPERSEC;
  const min = upper ? 0 : 1;
  const max = upper ? 15 : 6;

  function averageForPart(part, weights) {
    const mean = weightedMean();
    for (const item of weights) {
      if (item.part !== part || !Number.isFinite(item.weightPercent) || item.weightPercent <= 0) continue;
      const average = computeCategoryAverage(
        assessments || [], course, studentId, item.categoryId, settings, term
      );
      mean.add(average, item.weightPercent);
    }
    return mean.value();
  }

  function computePart(part) {
    const average = averageForPart(part, profile.weights) ?? averageForPart(part, profile.fallback || []);
    if (average === null) return { average: null, automatic: null, value: null, manual: false, weight: 0 };
    const override = !options.ignoreOverrides && term && course.partGradeOverrides?.find(item =>
      item.studentId === studentId && item.term === term && item.part === part
    );
    const manual = Number.isInteger(override?.value) && override.value >= min && override.value <= max;
    // Correct only floating-point noise around a half, never round the displayed hundredths.
    const rounded = Math.round(average + 8 * Number.EPSILON * Math.max(1, average));
    const automatic = Math.max(min, Math.min(max, rounded));
    const value = manual ? override.value : automatic;
    return { average, automatic, value, manual, weight: profile[part] };
  }

  const AT = computePart('AT');
  const ST = computePart('ST');
  const total = AT.weight + ST.weight;
  const overall = total ? (AT.value * AT.weight + ST.value * ST.weight) / total : null;
  if (total) {
    AT.weight /= total;
    ST.weight /= total;
  }
  return { AT, ST, overall };
}

export function computeWeightedOverallForAssessments(assessments, course, studentId, settings, term = null, options = {}) {
  return computePartGrades(assessments, course, studentId, settings, term, options).overall;
}

export function computeOverallGrade(course, studentId, state, selectedTerm, now, diagnostics) {
  const scope = resolveGradingResultScope(course, state, selectedTerm, now);
  for (const assessment of scope.allAssessments) {
    try { diagnostics?.assessment?.(scope, course, assessment); } catch (e) {}
  }
  const result = computeWeightedOverallForAssessments(scope.assessments, course, studentId, scope.settings, scope.currentTerm);
  try { diagnostics?.result?.(course, result); } catch (e) {}
  return result;
}

function computeMedian(valuesSortedAsc) {
  const n = valuesSortedAsc.length;
  if (n === 0) return null;
  if (n % 2 === 1) {
    return valuesSortedAsc[(n - 1) / 2];
  }
  const a = valuesSortedAsc[n / 2 - 1];
  const b = valuesSortedAsc[n / 2];
  return (a + b) / 2;
}

function buildDistribution(values, course) {
  let buckets;

  if (course.schemaMode === SCHEMA_MODES.GRADES) {
    buckets = [
      { label: 'bis 1,9', min: -Infinity, max: 1.95 },
      { label: '2,0–2,9', min: 1.95, max: 2.95 },
      { label: '3,0–3,9', min: 2.95, max: 3.95 },
      { label: '4,0–4,9', min: 3.95, max: 4.95 },
      { label: '5,0–5,9', min: 4.95, max: 5.95 },
      { label: 'ab 6,0', min: 5.95, max: Infinity }
    ];
  } else {
    buckets = [
      { label: '0–4', min: 0, max: 4.5 },
      { label: '5–9', min: 4.5, max: 9.5 },
      { label: '10–12', min: 9.5, max: 12.5 },
      { label: '13–15', min: 12.5, max: Infinity }
    ];
  }

  buckets.forEach(bucket => { bucket.count = 0; });

  for (const value of values) {
    for (const bucket of buckets) {
      if (value >= bucket.min && value < bucket.max) {
        bucket.count++;
        break;
      }
    }
  }

  return buckets.map(bucket => ({ label: bucket.label, count: bucket.count }));
}

export function computeCourseStatistics(course, state, now, diagnostics) {
  const enrollments = listEnrollmentsForCourse(state, course.id) || [];
  const values = [];

  for (const enrollment of enrollments) {
    const overall = computeOverallGrade(course, enrollment.studentId, state, null, now, diagnostics);
    if (overall !== null && Number.isFinite(overall)) {
      values.push(overall);
    }
  }

  if (values.length === 0) {
    return {
      count: 0,
      mean: null,
      median: null,
      distribution: []
    };
  }

  values.sort((a, b) => a - b);

  const count = values.length;
  const sum = values.reduce((accumulator, value) => accumulator + value, 0);
  const mean = sum / count;
  const median = computeMedian(values);
  const distribution = buildDistribution(values, course);

  return {
    count,
    mean,
    median,
    distribution,
    values
  };
}
