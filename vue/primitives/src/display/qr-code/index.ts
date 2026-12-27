export { default as QrCodeBackground } from './components/QrCodeBackground.vue';
export type { QrCodeBackgroundProps } from './components/QrCodeBackground.vue';
export { default as QrCodeCells } from './components/QrCodeCells.vue';
export type { QrCodeCellsProps } from './components/QrCodeCells.vue';
export { default as QrCodeLogo } from './components/QrCodeLogo.vue';
export type { QrCodeLogoProps } from './components/QrCodeLogo.vue';
export { default as QrCodeMarker } from './components/QrCodeMarker.vue';
export type { QrCodeMarkerProps } from './components/QrCodeMarker.vue';
export { default as QrCodeMarkers } from './components/QrCodeMarkers.vue';
export type { QrCodeMarkersProps } from './components/QrCodeMarkers.vue';
export { default as QrCodeRoot } from './components/QrCodeRoot.vue';
export type { QrCodeRootProps } from './components/QrCodeRoot.vue';
export {
  injectQrCodeContext,
  provideQrCodeContext,
  useQrCodeContext,
  type QrCodeContext,
  type QrCodeErrorCorrection,
  type QrCodeMargin,
} from './composables/context';
export {
  useQrCode,
  type UseQrCodeOptions,
  type UseQrCodeReturn,
} from './composables/useQrCode';
export {
  useQrCodeBackground,
  useQrCodeCells,
  useQrCodeLogo,
  useQrCodeMarker,
  useQrCodeMarkers,
  type QrCodeMembership,
  type UseQrCodeBackgroundOptions,
  type UseQrCodeBackgroundReturn,
  type UseQrCodeCellsOptions,
  type UseQrCodeCellsReturn,
  type UseQrCodeLogoOptions,
  type UseQrCodeLogoReturn,
  type UseQrCodeMarkerOptions,
  type UseQrCodeMarkerReturn,
  type UseQrCodeMarkersOptions,
  type UseQrCodeMarkersReturn,
} from './composables/useQrCodeParts';
export {
  cellList,
  cellsPath,
  circlePath,
  markerBallPath,
  markerFramePath,
  markerPlacements,
  roundedRectPath,
  type MarkerCorner,
  type MarkerPlacement,
  type QrCellDescriptor,
  type QrCellPattern,
  type QrCellRenderOptions,
  type QrCodeRegion,
  type QrMarkerBall,
  type QrMarkerFrame,
} from './composables/utils';
