import { compareText } from '../formatting/text.js';
import { parseAssessmentDateValue } from './terms.js';

export const columnModes = ['manual', 'date-asc', 'date-desc', 'title-asc', 'title-desc'];

export function repairColumnOrder(course, assessments) {
  const order = course.assessmentColumnOrder;
  if (!columnModes.includes(order?.mode)) {
    delete course.assessmentColumnOrder;
    return;
  }
  const ids = new Set(assessments.filter(a => a.courseId === course.id).map(a => a.id));
  if (Array.isArray(order.manualIds)) {
    order.manualIds = [...new Set(order.manualIds.filter(id => ids.has(id)))];
  } else delete order.manualIds;
}

export function orderAssessmentColumns(block, preference, courseAssessments) {
  const result = block.slice();
  const mode = preference?.mode || 'manual';
  if (mode === 'manual') {
    if (!preference?.manualIds?.length) return result;
    const ids = [...new Set([...preference.manualIds, ...courseAssessments.map(a => a.id)])];
    const rank = new Map(ids.map((id, index) => [id, index]));
    return result.sort((a, b) => rank.get(a.id) - rank.get(b.id));
  }
  const direction = mode.endsWith('-desc') ? -1 : 1;
  if (mode.startsWith('title-')) return result.sort((a, b) => direction * compareText(a.title, b.title));
  const dates = new Map(block.map(a => [a.id, parseAssessmentDateValue(a.date)]));
  return result.sort((a, b) => {
    const left = dates.get(a.id), right = dates.get(b.id);
    return left && right ? direction * (left - right) : Number(!!right) - Number(!!left);
  });
}

export function replaceVisibleSlots(ids, visibleIds) {
  const visible = new Set(visibleIds);
  let index = 0;
  return ids.map(id => visible.has(id) ? visibleIds[index++] : id);
}

export function moveAssessmentColumn(manualIds, visibleIds, sourceId, targetId) {
  const ids = [...new Set([...manualIds, ...visibleIds])];
  const moved = visibleIds.slice();
  const from = moved.indexOf(sourceId), to = moved.indexOf(targetId);
  if (from < 0 || to < 0) return ids;
  moved.splice(from, 1);
  moved.splice(to, 0, sourceId);
  return replaceVisibleSlots(ids, moved);
}
