import { resolveCategoryPart } from './state.js';
import { resolveUpperSecWrittenCategoryId } from './courses.js';

export function createInitialAssessmentsForCourse(DomainModel, state, course, term = null) {
  if (!course) return;
  const categories = state.settings.categories || [];
  if (!Array.isArray(categories) || categories.length === 0) return;

  const writtenId = resolveUpperSecWrittenCategoryId(state.settings, course);
  const active = categories.filter(category => category.active !== false);
  for (const [part, title, name] of [['AT', 'M1', 'Mündlich'], ['ST', 'S1', 'Schriftlich']]) {
    const matches = active.filter(category => resolveCategoryPart(category, writtenId) === part);
    const category = matches.find(item => item.id === writtenId) || matches.find(item => item.name === name) || matches[0];
    if (!category) continue;
    DomainModel.addAssessmentToState(state, DomainModel.createAssessment({
      courseId: course.id, categoryId: category.id, title, weight: 1, term
    }));
  }
}
