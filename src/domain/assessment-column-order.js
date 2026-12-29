import { compareText } from '../formatting/text.js';
import { parseAssessmentDateValue } from './terms.js';

export const columnModes = ['manual', 'date-asc', 'date-desc', 'title-asc', 'title-desc'];

export function repairColumnOrder(course, assessments) {
  const order = course.assessmentColumnOrder;
  if (!columnModes.includes(order?.mode)) {
    delete course.assessmentColumnOrder;
    return;
  }
  if (Array.isArray(order.summary)) {
    order.summary = [...new Set(order.summary.filter(key =>
      key === 'AT' || key === 'ST' || (typeof key === 'string' && key.startsWith('category:'))
    ))];
  } else delete order.summary;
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

// Each part stays paired with its editable grade. Half-year comparisons move together too.
export function summaryColumnLayout(groups, preference, writtenId, paired = false) {
  const width = paired ? 2 : 1;
  const blocks = new Map();
  const categories = groups.map(group => group.category);
  const names = categories.map(category => String(category.name || '').trim().toLowerCase());
  const oral = names.findIndex(name => /^(mündlich|muendlich|mündliche leistungen|mitarbeit)$/.test(name));
  const written = names.indexOf('schriftlich');
  const anchors = {
    AT: oral >= 0 ? oral : categories.findIndex(c => c.part === 'AT' && c.id !== writtenId),
    ST: written >= 0 ? written : categories.findIndex(c => c.id === writtenId || c.part === 'ST')
  };
  const keys = [];
  categories.forEach((category, index) => {
    const key = 'category:' + category.id;
    blocks.set(key, paired ? [2 * index, 2 * index + 1] : [index]);
    keys.push(key);
    for (const part of ['AT', 'ST']) if (anchors[part] === index) keys.push(part);
  });
  const start = categories.length * width;
  blocks.set('AT', [start, start + 1]);
  blocks.set('ST', [start + 2, start + 3]);
  if (anchors.AT < 0) keys.unshift('AT');
  if (anchors.ST < 0) keys.push('ST');
  const saved = Array.isArray(preference?.summary) ? preference.summary : [];
  const visible = [...new Set(saved.filter(key => blocks.has(key)))];
  const ordered = replaceVisibleSlots(keys, visible);
  return { keys: ordered, indices: ordered.flatMap(key => blocks.get(key)) };
}
