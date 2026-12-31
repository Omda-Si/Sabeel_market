import { t } from './api';

const STATUS = {
  PENDING: ['قيد المراجعة', 'Pending'],
  APPROVED: ['معتمد', 'Approved'],
  REJECTED: ['مرفوض', 'Rejected'],
  SUSPENDED: ['موقوف', 'Suspended'],
  DRAFT: ['مسودة', 'Draft'],
  IN_REVIEW: ['بانتظار المراجعة', 'In review'],
  LIVE: ['معروض', 'Live'],
  ARCHIVED: ['مؤرشف', 'Archived'],
  HIDDEN: ['مخفي', 'Hidden'],
  PENDING_PAYMENT: ['بانتظار الدفع', 'Pending payment'],
  PAID: ['مدفوع', 'Paid'],
  CANCELLED: ['ملغى', 'Cancelled'],
  COMPLETED: ['مكتمل', 'Completed'],
  CONFIRMED: ['مؤكد', 'Confirmed'],
  SHIPPED: ['تم الشحن', 'Shipped'],
  DELIVERED: ['تم التسليم', 'Delivered'],
  PROCESSING: ['قيد التنفيذ', 'Processing'],
  FAILED: ['فشل', 'Failed'],
  REFUNDED: ['مسترد', 'Refunded'],
  FAMILY: ['أسرة منتجة', 'Family'],
  NGO: ['جمعية', 'NGO'],
};

export function labelStatus(locale, value) {
  const pair = STATUS[value];
  if (!pair) return value || '';
  return t(locale, pair[0], pair[1]);
}

export function riyalsToHalalas(value) {
  return Math.round(Number(value) * 100);
}

export function halalasToRiyals(value) {
  return ((Number(value) || 0) / 100).toFixed(2);
}
