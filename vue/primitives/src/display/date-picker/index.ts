export { default as DatePickerAnchor } from './components/DatePickerAnchor.vue';
export type { DatePickerAnchorProps } from './components/DatePickerAnchor.vue';
export { default as DatePickerCalendar } from './components/DatePickerCalendar.vue';
export type { DatePickerCalendarProps } from './components/DatePickerCalendar.vue';
export { default as DatePickerClose } from './components/DatePickerClose.vue';
export type { DatePickerCloseProps } from './components/DatePickerClose.vue';
export { default as DatePickerContent } from './components/DatePickerContent.vue';
export type { DatePickerContentEmits, DatePickerContentProps } from './components/DatePickerContent.vue';
export { default as DatePickerField } from './components/DatePickerField.vue';
export { default as DatePickerInput } from './components/DatePickerField.vue';
export type { DatePickerFieldProps } from './components/DatePickerField.vue';
export { default as DatePickerFieldRoot } from './components/DatePickerFieldRoot.vue';
export type { DatePickerFieldRootProps, DatePickerFieldRootSlot } from './components/DatePickerFieldRoot.vue';
export { default as DatePickerFieldSegment } from './components/DatePickerFieldSegment.vue';
export type { DatePickerFieldSegmentProps } from './components/DatePickerFieldSegment.vue';
export { default as DatePickerPortal } from './components/DatePickerPortal.vue';
export type { DatePickerPortalProps } from './components/DatePickerPortal.vue';
export { default as DatePickerRoot } from './components/DatePickerRoot.vue';
export type { DatePickerRootEmits, DatePickerRootProps } from './components/DatePickerRoot.vue';
export { default as DatePickerTrigger } from './components/DatePickerTrigger.vue';
export type { DatePickerTriggerProps } from './components/DatePickerTrigger.vue';

// PopperArrow re-exported as DatePickerArrow (shares PopperContentContext provided by DatePickerContent).
export { PopperArrow as DatePickerArrow } from '../../overlays/popper';
export type { PopperArrowProps as DatePickerArrowProps } from '../../overlays/popper';

// Calendar subparts re-exported as DatePicker* aliases (share CalendarContext provided by DatePickerRoot).
export { default as DatePickerCell } from '../calendar/components/CalendarCell.vue';
export { default as DatePickerCellTrigger } from '../calendar/components/CalendarCellTrigger.vue';
export { default as DatePickerGrid } from '../calendar/components/CalendarGrid.vue';
export { default as DatePickerGridBody } from '../calendar/components/CalendarGridBody.vue';
export { default as DatePickerGridHead } from '../calendar/components/CalendarGridHead.vue';
export { default as DatePickerGridRow } from '../calendar/components/CalendarGridRow.vue';
export { default as DatePickerHeadCell } from '../calendar/components/CalendarHeadCell.vue';
export { default as DatePickerHeader } from '../calendar/components/CalendarHeader.vue';
export { default as DatePickerHeading } from '../calendar/components/CalendarHeading.vue';
export { default as DatePickerNext } from '../calendar/components/CalendarNext.vue';
export { default as DatePickerPrev } from '../calendar/components/CalendarPrev.vue';

export {
  injectDatePickerContext,
  injectDatePickerFieldContext,
  injectDatePickerPortalContext,
  provideDatePickerContext,
  provideDatePickerFieldContext,
  provideDatePickerPortalContext,
  provideDatePickerRootContext,
  useDatePickerFieldContext,
  useDatePickerRootContext,
} from './composables/context';
export type { DatePickerFieldContext, DatePickerRootContext } from './composables/context';

export {
  applySegmentKeydown,
  createSegmentContents,
  hasTimeGranularity,
  initializeSegmentValues,
  isEditableSegmentPart,
  isSegmentValuesComplete,
  resolveHourCycle,
  segmentValuesToDate,
  syncSegmentValues,
} from './composables/dateField';
export type {
  DateSegmentPart,
  DateStep,
  DayPeriod,
  EditableSegmentPart,
  Granularity,
  HourCycle,
  SegmentContent,
  SegmentPart,
  SegmentValues,
  TimeSegmentPart,
  TypeAheadState,
} from './composables/dateField';

export { parseLocalizedDate } from './composables/parseLocalized';

export { useDatePicker } from './composables/useDatePicker';
export type {
  DatePickerChangeReason,
  DatePickerOpenReason,
  UseDatePickerOptions,
  UseDatePickerReturn,
} from './composables/useDatePicker';

export {
  useDatePickerAnchor,
  useDatePickerCalendar,
  useDatePickerClose,
  useDatePickerContent,
  useDatePickerField,
  useDatePickerPlainField,
  useDatePickerSegment,
  useDatePickerTrigger,
} from './composables/useDatePickerParts';
export type {
  UseDatePickerAnchorOptions,
  UseDatePickerAnchorReturn,
  UseDatePickerCalendarReturn,
  UseDatePickerCloseOptions,
  UseDatePickerCloseReturn,
  UseDatePickerContentOptions,
  UseDatePickerContentReturn,
  UseDatePickerFieldOptions,
  UseDatePickerFieldReturn,
  UseDatePickerPlainFieldOptions,
  UseDatePickerPlainFieldReturn,
  UseDatePickerSegmentOptions,
  UseDatePickerSegmentReturn,
  UseDatePickerTriggerOptions,
  UseDatePickerTriggerReturn,
} from './composables/useDatePickerParts';
