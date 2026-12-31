<script setup lang="ts">
import AccordionContent from '../../../../src/disclosure/accordion/components/AccordionContent.vue';
import AlphaSliderRoot from '../../../../src/color/alpha-slider/components/AlphaSliderRoot.vue';
import AlphaSliderThumb from '../../../../src/color/alpha-slider/components/AlphaSliderThumb.vue';
import AngleDialRoot from '../../../../src/canvas/angle-dial/components/AngleDialRoot.vue';
import AngleDialThumb from '../../../../src/canvas/angle-dial/components/AngleDialThumb.vue';
import CanvasStageContent from '../../../../src/canvas/canvas-stage/components/CanvasStageContent.vue';
import CanvasStagePane from '../../../../src/canvas/canvas-stage/components/CanvasStagePane.vue';
import CanvasStageRoot from '../../../../src/canvas/canvas-stage/components/CanvasStageRoot.vue';
import CanvasStageZoomIndicator from '../../../../src/canvas/canvas-stage/components/CanvasStageZoomIndicator.vue';
import ColorAreaRoot from '../../../../src/color/color-area/components/ColorAreaRoot.vue';
import ColorAreaThumb from '../../../../src/color/color-area/components/ColorAreaThumb.vue';
import ColorFieldInput from '../../../../src/color/color-field/components/ColorFieldInput.vue';
import ColorFieldLabel from '../../../../src/color/color-field/components/ColorFieldLabel.vue';
import ColorFieldRoot from '../../../../src/color/color-field/components/ColorFieldRoot.vue';
import ColorFieldSwatch from '../../../../src/color/color-field/components/ColorFieldSwatch.vue';
import CompareSliderAfter from '../../../../src/canvas/compare-slider/components/CompareSliderAfter.vue';
import CompareSliderBefore from '../../../../src/canvas/compare-slider/components/CompareSliderBefore.vue';
import CompareSliderDivider from '../../../../src/canvas/compare-slider/components/CompareSliderDivider.vue';
import CompareSliderHandle from '../../../../src/canvas/compare-slider/components/CompareSliderHandle.vue';
import CompareSliderRoot from '../../../../src/canvas/compare-slider/components/CompareSliderRoot.vue';
import CropArea from '../../../../src/canvas/crop/components/CropArea.vue';
import CropGrid from '../../../../src/canvas/crop/components/CropGrid.vue';
import CropHandle from '../../../../src/canvas/crop/components/CropHandle.vue';
import CropOverlay from '../../../../src/canvas/crop/components/CropOverlay.vue';
import CropRoot from '../../../../src/canvas/crop/components/CropRoot.vue';
import CurveEditorCurve from '../../../../src/canvas/curve-editor/components/CurveEditorCurve.vue';
import CurveEditorGrid from '../../../../src/canvas/curve-editor/components/CurveEditorGrid.vue';
import CurveEditorHandle from '../../../../src/canvas/curve-editor/components/CurveEditorHandle.vue';
import CurveEditorPoint from '../../../../src/canvas/curve-editor/components/CurveEditorPoint.vue';
import CurveEditorRoot from '../../../../src/canvas/curve-editor/components/CurveEditorRoot.vue';
import FlowBackground from '../../../../src/canvas/flow/components/FlowBackground.vue';
import FlowConnectionLine from '../../../../src/canvas/flow/components/FlowConnectionLine.vue';
import FlowControls from '../../../../src/canvas/flow/components/FlowControls.vue';
import FlowEdgeItem from '../../../../src/canvas/flow/components/FlowEdgeItem.vue';
import FlowEdgeRenderer from '../../../../src/canvas/flow/components/FlowEdgeRenderer.vue';
import FlowHandle from '../../../../src/canvas/flow/components/FlowHandle.vue';
import FlowMiniMap from '../../../../src/canvas/flow/components/FlowMiniMap.vue';
import FlowNodeItem from '../../../../src/canvas/flow/components/FlowNodeItem.vue';
import FlowNodeRenderer from '../../../../src/canvas/flow/components/FlowNodeRenderer.vue';
import FlowNodeResizer from '../../../../src/canvas/flow/components/FlowNodeResizer.vue';
import FlowNodeToolbar from '../../../../src/canvas/flow/components/FlowNodeToolbar.vue';
import FlowPane from '../../../../src/canvas/flow/components/FlowPane.vue';
import FlowPanel from '../../../../src/canvas/flow/components/FlowPanel.vue';
import FlowRoot from '../../../../src/canvas/flow/components/FlowRoot.vue';
import FlowViewport from '../../../../src/canvas/flow/components/FlowViewport.vue';
import GradientEditorAngle from '../../../../src/canvas/gradient-editor/components/GradientEditorAngle.vue';
import GradientEditorColorEditor from '../../../../src/canvas/gradient-editor/components/GradientEditorColorEditor.vue';
import GradientEditorRoot from '../../../../src/canvas/gradient-editor/components/GradientEditorRoot.vue';
import GradientEditorStop from '../../../../src/canvas/gradient-editor/components/GradientEditorStop.vue';
import GradientEditorStops from '../../../../src/canvas/gradient-editor/components/GradientEditorStops.vue';
import GradientEditorTrack from '../../../../src/canvas/gradient-editor/components/GradientEditorTrack.vue';
import HistogramBars from '../../../../src/canvas/histogram/components/HistogramBars.vue';
import HistogramRoot from '../../../../src/canvas/histogram/components/HistogramRoot.vue';
import HueSliderRoot from '../../../../src/color/hue-slider/components/HueSliderRoot.vue';
import HueSliderThumb from '../../../../src/color/hue-slider/components/HueSliderThumb.vue';
import KeyframeTrackEasingEditor from '../../../../src/canvas/keyframe-track/components/KeyframeTrackEasingEditor.vue';
import KeyframeTrackKeyframe from '../../../../src/canvas/keyframe-track/components/KeyframeTrackKeyframe.vue';
import KeyframeTrackRoot from '../../../../src/canvas/keyframe-track/components/KeyframeTrackRoot.vue';
import KeyframeTrackSegment from '../../../../src/canvas/keyframe-track/components/KeyframeTrackSegment.vue';
import LevelsHandleValue from '../../../../src/canvas/levels/components/LevelsHandleValue.vue';
import LevelsRoot from '../../../../src/canvas/levels/components/LevelsRoot.vue';
import LevelsThumb from '../../../../src/canvas/levels/components/LevelsThumb.vue';
import LevelsTrack from '../../../../src/canvas/levels/components/LevelsTrack.vue';
import MaskedInputClear from '../../../../src/forms/masked-input/components/MaskedInputClear.vue';
import MaskedInputInput from '../../../../src/forms/masked-input/components/MaskedInputInput.vue';
import MaskedInputRoot from '../../../../src/forms/masked-input/components/MaskedInputRoot.vue';
import SplitterGroup from '../../../../src/display/splitter/components/SplitterGroup.vue';
import SplitterPanel from '../../../../src/display/splitter/components/SplitterPanel.vue';
import SplitterResizeHandle from '../../../../src/display/splitter/components/SplitterResizeHandle.vue';
import TimeFieldRoot from '../../../../src/forms/time-field/components/TimeFieldRoot.vue';
import TimeFieldSegment from '../../../../src/forms/time-field/components/TimeFieldSegment.vue';
import TimelineClip from '../../../../src/canvas/timeline/components/TimelineClip.vue';
import TimelineClipHandle from '../../../../src/canvas/timeline/components/TimelineClipHandle.vue';
import TimelineMarker from '../../../../src/canvas/timeline/components/TimelineMarker.vue';
import TimelinePlayhead from '../../../../src/canvas/timeline/components/TimelinePlayhead.vue';
import TimelineRoot from '../../../../src/canvas/timeline/components/TimelineRoot.vue';
import TimelineRuler from '../../../../src/canvas/timeline/components/TimelineRuler.vue';
import TimelineSelection from '../../../../src/canvas/timeline/components/TimelineSelection.vue';
import TimelineTrack from '../../../../src/canvas/timeline/components/TimelineTrack.vue';
import TimelineTrackHeader from '../../../../src/canvas/timeline/components/TimelineTrackHeader.vue';
import TimelineTracks from '../../../../src/canvas/timeline/components/TimelineTracks.vue';
import TimeRulerCursor from '../../../../src/canvas/time-ruler/components/TimeRulerCursor.vue';
import TimeRulerLabel from '../../../../src/canvas/time-ruler/components/TimeRulerLabel.vue';
import TimeRulerRoot from '../../../../src/canvas/time-ruler/components/TimeRulerRoot.vue';
import TimeRulerScreenReaderSummary from '../../../../src/canvas/time-ruler/components/TimeRulerScreenReaderSummary.vue';
import TimeRulerTick from '../../../../src/canvas/time-ruler/components/TimeRulerTick.vue';
import TransformBoxHandle from '../../../../src/canvas/transform-box/components/TransformBoxHandle.vue';
import TransformBoxRoot from '../../../../src/canvas/transform-box/components/TransformBoxRoot.vue';
import TransformBoxRotateHandle from '../../../../src/canvas/transform-box/components/TransformBoxRotateHandle.vue';
import TransformBoxStatus from '../../../../src/canvas/transform-box/components/TransformBoxStatus.vue';
import ViewportContent from '../../../../src/canvas/zoom-pan/components/ViewportContent.vue';
import ViewportRoot from '../../../../src/canvas/zoom-pan/components/ViewportRoot.vue';
import ViewportSurface from '../../../../src/canvas/zoom-pan/components/ViewportSurface.vue';
import WaveformBars from '../../../../src/canvas/waveform/components/WaveformBars.vue';
import WaveformCursor from '../../../../src/canvas/waveform/components/WaveformCursor.vue';
import WaveformEmpty from '../../../../src/canvas/waveform/components/WaveformEmpty.vue';
import WaveformPath from '../../../../src/canvas/waveform/components/WaveformPath.vue';
import WaveformRegion from '../../../../src/canvas/waveform/components/WaveformRegion.vue';
import WaveformRegionHandle from '../../../../src/canvas/waveform/components/WaveformRegionHandle.vue';
import WaveformRoot from '../../../../src/canvas/waveform/components/WaveformRoot.vue';
import WaveformSelectionPreview from '../../../../src/canvas/waveform/components/WaveformSelectionPreview.vue';
import AccordionHeader from '../../../../src/disclosure/accordion/components/AccordionHeader.vue';
import AccordionItem from '../../../../src/disclosure/accordion/components/AccordionItem.vue';
import AccordionRoot from '../../../../src/disclosure/accordion/components/AccordionRoot.vue';
import AccordionTrigger from '../../../../src/disclosure/accordion/components/AccordionTrigger.vue';
import AspectRatio from '../../../../src/display/aspect-ratio/components/AspectRatio.vue';
import AvatarFallback from '../../../../src/display/avatar/components/AvatarFallback.vue';
import AvatarImage from '../../../../src/display/avatar/components/AvatarImage.vue';
import AvatarRoot from '../../../../src/display/avatar/components/AvatarRoot.vue';
import CalendarCell from '../../../../src/display/calendar/components/CalendarCell.vue';
import CalendarCellTrigger from '../../../../src/display/calendar/components/CalendarCellTrigger.vue';
import CalendarGrid from '../../../../src/display/calendar/components/CalendarGrid.vue';
import CalendarGridBody from '../../../../src/display/calendar/components/CalendarGridBody.vue';
import CalendarGridHead from '../../../../src/display/calendar/components/CalendarGridHead.vue';
import CalendarGridRow from '../../../../src/display/calendar/components/CalendarGridRow.vue';
import CalendarHeadCell from '../../../../src/display/calendar/components/CalendarHeadCell.vue';
import CalendarHeader from '../../../../src/display/calendar/components/CalendarHeader.vue';
import CalendarHeading from '../../../../src/display/calendar/components/CalendarHeading.vue';
import CalendarNext from '../../../../src/display/calendar/components/CalendarNext.vue';
import CalendarPrev from '../../../../src/display/calendar/components/CalendarPrev.vue';
import CalendarRoot from '../../../../src/display/calendar/components/CalendarRoot.vue';
import DatePickerAnchor from '../../../../src/display/date-picker/components/DatePickerAnchor.vue';
import DatePickerCalendar from '../../../../src/display/date-picker/components/DatePickerCalendar.vue';
import DatePickerClose from '../../../../src/display/date-picker/components/DatePickerClose.vue';
import DatePickerContent from '../../../../src/display/date-picker/components/DatePickerContent.vue';
import DatePickerField from '../../../../src/display/date-picker/components/DatePickerField.vue';
import DatePickerFieldRoot from '../../../../src/display/date-picker/components/DatePickerFieldRoot.vue';
import DatePickerFieldSegment from '../../../../src/display/date-picker/components/DatePickerFieldSegment.vue';
import DatePickerPortal from '../../../../src/display/date-picker/components/DatePickerPortal.vue';
import DatePickerRoot from '../../../../src/display/date-picker/components/DatePickerRoot.vue';
import DatePickerTrigger from '../../../../src/display/date-picker/components/DatePickerTrigger.vue';
import { DatePickerArrow } from '../../../../src/display/date-picker';
import ProgressIndicator from '../../../../src/display/progress/components/ProgressIndicator.vue';
import ProgressRoot from '../../../../src/display/progress/components/ProgressRoot.vue';
import QrCodeBackground from '../../../../src/display/qr-code/components/QrCodeBackground.vue';
import QrCodeCells from '../../../../src/display/qr-code/components/QrCodeCells.vue';
import QrCodeLogo from '../../../../src/display/qr-code/components/QrCodeLogo.vue';
import QrCodeMarker from '../../../../src/display/qr-code/components/QrCodeMarker.vue';
import QrCodeMarkers from '../../../../src/display/qr-code/components/QrCodeMarkers.vue';
import QrCodeRoot from '../../../../src/display/qr-code/components/QrCodeRoot.vue';
import ScrollAreaCorner from '../../../../src/display/scroll-area/components/ScrollAreaCorner.vue';
import ScrollAreaRoot from '../../../../src/display/scroll-area/components/ScrollAreaRoot.vue';
import ScrollAreaScrollbar from '../../../../src/display/scroll-area/components/ScrollAreaScrollbar.vue';
import ScrollAreaScrollbarGlimpse from '../../../../src/display/scroll-area/components/ScrollAreaScrollbarGlimpse.vue';
import ScrollAreaThumb from '../../../../src/display/scroll-area/components/ScrollAreaThumb.vue';
import ScrollAreaViewport from '../../../../src/display/scroll-area/components/ScrollAreaViewport.vue';
import Separator from '../../../../src/display/separator/components/Separator.vue';
import CollapsibleContent from '../../../../src/disclosure/collapsible/components/CollapsibleContent.vue';
import CollapsibleRoot from '../../../../src/disclosure/collapsible/components/CollapsibleRoot.vue';
import CollapsibleTrigger from '../../../../src/disclosure/collapsible/components/CollapsibleTrigger.vue';
import CheckboxGroupRoot from '../../../../src/forms/checkbox/components/CheckboxGroupRoot.vue';
import CheckboxIndicator from '../../../../src/forms/checkbox/components/CheckboxIndicator.vue';
import CheckboxRoot from '../../../../src/forms/checkbox/components/CheckboxRoot.vue';
import CommandCancel from '../../../../src/menus/command/components/CommandCancel.vue';
import CommandEmpty from '../../../../src/menus/command/components/CommandEmpty.vue';
import CommandGroup from '../../../../src/menus/command/components/CommandGroup.vue';
import CommandGroupLabel from '../../../../src/menus/command/components/CommandGroupLabel.vue';
import CommandInput from '../../../../src/menus/command/components/CommandInput.vue';
import CommandItem from '../../../../src/menus/command/components/CommandItem.vue';
import CommandItemIndicator from '../../../../src/menus/command/components/CommandItemIndicator.vue';
import CommandList from '../../../../src/menus/command/components/CommandList.vue';
import CommandLoading from '../../../../src/menus/command/components/CommandLoading.vue';
import CommandRoot from '../../../../src/menus/command/components/CommandRoot.vue';
import CommandSeparator from '../../../../src/menus/command/components/CommandSeparator.vue';
import AlertDialogAction from '../../../../src/overlays/alert-dialog/components/AlertDialogAction.vue';
import AlertDialogCancel from '../../../../src/overlays/alert-dialog/components/AlertDialogCancel.vue';
import AlertDialogContent from '../../../../src/overlays/alert-dialog/components/AlertDialogContent.vue';
import AlertDialogRoot from '../../../../src/overlays/alert-dialog/components/AlertDialogRoot.vue';
import DrawerContent from '../../../../src/overlays/drawer/components/DrawerContent.vue';
import DrawerHandle from '../../../../src/overlays/drawer/components/DrawerHandle.vue';
import DrawerRoot from '../../../../src/overlays/drawer/components/DrawerRoot.vue';
import HoverCardRoot from '../../../../src/overlays/hover-card/components/HoverCardRoot.vue';
import HoverCardTrigger from '../../../../src/overlays/hover-card/components/HoverCardTrigger.vue';
import TooltipRoot from '../../../../src/overlays/tooltip/components/TooltipRoot.vue';
import TooltipTrigger from '../../../../src/overlays/tooltip/components/TooltipTrigger.vue';
import PopoverAnchor from '../../../../src/overlays/popover/components/PopoverAnchor.vue';
import PopoverClose from '../../../../src/overlays/popover/components/PopoverClose.vue';
import PopoverContent from '../../../../src/overlays/popover/components/PopoverContent.vue';
import PopoverRoot from '../../../../src/overlays/popover/components/PopoverRoot.vue';
import PopoverTrigger from '../../../../src/overlays/popover/components/PopoverTrigger.vue';
import PopperAnchor from '../../../../src/overlays/popper/components/PopperAnchor.vue';
import PopperArrow from '../../../../src/overlays/popper/components/PopperArrow.vue';
import PopperContent from '../../../../src/overlays/popper/components/PopperContent.vue';
import PopperRoot from '../../../../src/overlays/popper/components/PopperRoot.vue';
import DialogClose from '../../../../src/overlays/dialog/components/DialogClose.vue';
import DialogContent from '../../../../src/overlays/dialog/components/DialogContent.vue';
import DialogDescription from '../../../../src/overlays/dialog/components/DialogDescription.vue';
import DialogOverlay from '../../../../src/overlays/dialog/components/DialogOverlay.vue';
import DialogPortal from '../../../../src/overlays/dialog/components/DialogPortal.vue';
import DialogRoot from '../../../../src/overlays/dialog/components/DialogRoot.vue';
import DialogTitle from '../../../../src/overlays/dialog/components/DialogTitle.vue';
import DialogTrigger from '../../../../src/overlays/dialog/components/DialogTrigger.vue';
import Label from '../../../../src/forms/label/components/Label.vue';
import ListboxContent from '../../../../src/selection/listbox/components/ListboxContent.vue';
import ListboxFilter from '../../../../src/selection/listbox/components/ListboxFilter.vue';
import ListboxGroup from '../../../../src/selection/listbox/components/ListboxGroup.vue';
import ListboxGroupLabel from '../../../../src/selection/listbox/components/ListboxGroupLabel.vue';
import SelectArrow from '../../../../src/selection/select/components/SelectArrow.vue';
import SelectContent from '../../../../src/selection/select/components/SelectContent.vue';
import SelectGroup from '../../../../src/selection/select/components/SelectGroup.vue';
import SelectIcon from '../../../../src/selection/select/components/SelectIcon.vue';
import SelectItem from '../../../../src/selection/select/components/SelectItem.vue';
import SelectItemIndicator from '../../../../src/selection/select/components/SelectItemIndicator.vue';
import SelectItemText from '../../../../src/selection/select/components/SelectItemText.vue';
import SelectLabel from '../../../../src/selection/select/components/SelectLabel.vue';
import SelectPortal from '../../../../src/selection/select/components/SelectPortal.vue';
import SelectRoot from '../../../../src/selection/select/components/SelectRoot.vue';
import SelectSeparator from '../../../../src/selection/select/components/SelectSeparator.vue';
import SelectTrigger from '../../../../src/selection/select/components/SelectTrigger.vue';
import SelectValue from '../../../../src/selection/select/components/SelectValue.vue';
import SelectViewport from '../../../../src/selection/select/components/SelectViewport.vue';
import ComboboxAnchor from '../../../../src/selection/combobox/components/ComboboxAnchor.vue';
import ComboboxArrow from '../../../../src/selection/combobox/components/ComboboxArrow.vue';
import ComboboxCancel from '../../../../src/selection/combobox/components/ComboboxCancel.vue';
import ComboboxContent from '../../../../src/selection/combobox/components/ComboboxContent.vue';
import ComboboxEmpty from '../../../../src/selection/combobox/components/ComboboxEmpty.vue';
import ComboboxGroup from '../../../../src/selection/combobox/components/ComboboxGroup.vue';
import ComboboxInput from '../../../../src/selection/combobox/components/ComboboxInput.vue';
import ComboboxItem from '../../../../src/selection/combobox/components/ComboboxItem.vue';
import ComboboxItemIndicator from '../../../../src/selection/combobox/components/ComboboxItemIndicator.vue';
import ComboboxLabel from '../../../../src/selection/combobox/components/ComboboxLabel.vue';
import ComboboxPortal from '../../../../src/selection/combobox/components/ComboboxPortal.vue';
import ComboboxRoot from '../../../../src/selection/combobox/components/ComboboxRoot.vue';
import ComboboxSeparator from '../../../../src/selection/combobox/components/ComboboxSeparator.vue';
import ComboboxTrigger from '../../../../src/selection/combobox/components/ComboboxTrigger.vue';
import ComboboxViewport from '../../../../src/selection/combobox/components/ComboboxViewport.vue';
import ComboboxVirtualizer from '../../../../src/selection/combobox/components/ComboboxVirtualizer.vue';
import ListboxItem from '../../../../src/selection/listbox/components/ListboxItem.vue';
import ListboxItemIndicator from '../../../../src/selection/listbox/components/ListboxItemIndicator.vue';
import ListboxRoot from '../../../../src/selection/listbox/components/ListboxRoot.vue';
import ContextMenuRoot from '../../../../src/menus/context-menu/components/ContextMenuRoot.vue';
import ContextMenuTrigger from '../../../../src/menus/context-menu/components/ContextMenuTrigger.vue';
import DropdownMenuRoot from '../../../../src/menus/dropdown-menu/components/DropdownMenuRoot.vue';
import DropdownMenuTrigger from '../../../../src/menus/dropdown-menu/components/DropdownMenuTrigger.vue';
import MenubarMenu from '../../../../src/menus/menubar/components/MenubarMenu.vue';
import MenubarRoot from '../../../../src/menus/menubar/components/MenubarRoot.vue';
import MenubarTrigger from '../../../../src/menus/menubar/components/MenubarTrigger.vue';
import NavigationMenuItem from '../../../../src/menus/navigation-menu/components/NavigationMenuItem.vue';
import NavigationMenuLink from '../../../../src/menus/navigation-menu/components/NavigationMenuLink.vue';
import NavigationMenuList from '../../../../src/menus/navigation-menu/components/NavigationMenuList.vue';
import NavigationMenuRoot from '../../../../src/menus/navigation-menu/components/NavigationMenuRoot.vue';
import NavigationMenuSub from '../../../../src/menus/navigation-menu/components/NavigationMenuSub.vue';
import NavigationMenuTrigger from '../../../../src/menus/navigation-menu/components/NavigationMenuTrigger.vue';
import NavigationMenuViewport from '../../../../src/menus/navigation-menu/components/NavigationMenuViewport.vue';
import PaginationEllipsis from '../../../../src/navigation/pagination/components/PaginationEllipsis.vue';
import PaginationFirst from '../../../../src/navigation/pagination/components/PaginationFirst.vue';
import PaginationLast from '../../../../src/navigation/pagination/components/PaginationLast.vue';
import PaginationList from '../../../../src/navigation/pagination/components/PaginationList.vue';
import PaginationListItem from '../../../../src/navigation/pagination/components/PaginationListItem.vue';
import PaginationNext from '../../../../src/navigation/pagination/components/PaginationNext.vue';
import PaginationPrev from '../../../../src/navigation/pagination/components/PaginationPrev.vue';
import PaginationRoot from '../../../../src/navigation/pagination/components/PaginationRoot.vue';
import ToolbarButton from '../../../../src/menus/toolbar/components/ToolbarButton.vue';
import ToolbarLink from '../../../../src/menus/toolbar/components/ToolbarLink.vue';
import ToolbarRoot from '../../../../src/menus/toolbar/components/ToolbarRoot.vue';
import ToolbarSeparator from '../../../../src/menus/toolbar/components/ToolbarSeparator.vue';
import ToolbarToggleGroup from '../../../../src/menus/toolbar/components/ToolbarToggleGroup.vue';
import ToolbarToggleItem from '../../../../src/menus/toolbar/components/ToolbarToggleItem.vue';
import MenuCheckboxItem from '../../../../src/menus/menu/components/MenuCheckboxItem.vue';
import MenuContent from '../../../../src/menus/menu/components/MenuContent.vue';
import MenuGroup from '../../../../src/menus/menu/components/MenuGroup.vue';
import MenuItem from '../../../../src/menus/menu/components/MenuItem.vue';
import MenuItemIndicator from '../../../../src/menus/menu/components/MenuItemIndicator.vue';
import MenuLabel from '../../../../src/menus/menu/components/MenuLabel.vue';
import MenuRadioGroup from '../../../../src/menus/menu/components/MenuRadioGroup.vue';
import MenuRadioItem from '../../../../src/menus/menu/components/MenuRadioItem.vue';
import MenuRoot from '../../../../src/menus/menu/components/MenuRoot.vue';
import MenuSeparator from '../../../../src/menus/menu/components/MenuSeparator.vue';
import MenuSub from '../../../../src/menus/menu/components/MenuSub.vue';
import MenuSubTrigger from '../../../../src/menus/menu/components/MenuSubTrigger.vue';
import EditableArea from '../../../../src/forms/editable/components/EditableArea.vue';
import EditableCancelTrigger from '../../../../src/forms/editable/components/EditableCancelTrigger.vue';
import EditableEditTrigger from '../../../../src/forms/editable/components/EditableEditTrigger.vue';
import EditableInput from '../../../../src/forms/editable/components/EditableInput.vue';
import EditablePreview from '../../../../src/forms/editable/components/EditablePreview.vue';
import EditableRoot from '../../../../src/forms/editable/components/EditableRoot.vue';
import EditableSubmitTrigger from '../../../../src/forms/editable/components/EditableSubmitTrigger.vue';
import NumberFieldDecrement from '../../../../src/forms/number-field/components/NumberFieldDecrement.vue';
import NumberFieldIncrement from '../../../../src/forms/number-field/components/NumberFieldIncrement.vue';
import NumberFieldInput from '../../../../src/forms/number-field/components/NumberFieldInput.vue';
import NumberFieldRoot from '../../../../src/forms/number-field/components/NumberFieldRoot.vue';
import PinInputInput from '../../../../src/forms/pin-input/components/PinInputInput.vue';
import PinInputRoot from '../../../../src/forms/pin-input/components/PinInputRoot.vue';
import Radio from '../../../../src/forms/radio-group/components/Radio.vue';
import RadioGroupIndicator from '../../../../src/forms/radio-group/components/RadioGroupIndicator.vue';
import RadioGroupItem from '../../../../src/forms/radio-group/components/RadioGroupItem.vue';
import RadioGroupRoot from '../../../../src/forms/radio-group/components/RadioGroupRoot.vue';
import SliderRange from '../../../../src/forms/slider/components/SliderRange.vue';
import SliderRoot from '../../../../src/forms/slider/components/SliderRoot.vue';
import SliderThumb from '../../../../src/forms/slider/components/SliderThumb.vue';
import SliderTrack from '../../../../src/forms/slider/components/SliderTrack.vue';
import StepperDescription from '../../../../src/forms/stepper/components/StepperDescription.vue';
import StepperIndicator from '../../../../src/forms/stepper/components/StepperIndicator.vue';
import StepperItem from '../../../../src/forms/stepper/components/StepperItem.vue';
import StepperRoot from '../../../../src/forms/stepper/components/StepperRoot.vue';
import StepperSeparator from '../../../../src/forms/stepper/components/StepperSeparator.vue';
import StepperTitle from '../../../../src/forms/stepper/components/StepperTitle.vue';
import StepperTrigger from '../../../../src/forms/stepper/components/StepperTrigger.vue';
import SwitchRoot from '../../../../src/forms/switch/components/SwitchRoot.vue';
import SwitchThumb from '../../../../src/forms/switch/components/SwitchThumb.vue';
import TabsContent from '../../../../src/disclosure/tabs/components/TabsContent.vue';
import TabsIndicator from '../../../../src/disclosure/tabs/components/TabsIndicator.vue';
import TabsList from '../../../../src/disclosure/tabs/components/TabsList.vue';
import TabsRoot from '../../../../src/disclosure/tabs/components/TabsRoot.vue';
import TabsTrigger from '../../../../src/disclosure/tabs/components/TabsTrigger.vue';
import TagsInputClear from '../../../../src/forms/tags-input/components/TagsInputClear.vue';
import TagsInputInput from '../../../../src/forms/tags-input/components/TagsInputInput.vue';
import TagsInputItem from '../../../../src/forms/tags-input/components/TagsInputItem.vue';
import TagsInputItemDelete from '../../../../src/forms/tags-input/components/TagsInputItemDelete.vue';
import TagsInputItemText from '../../../../src/forms/tags-input/components/TagsInputItemText.vue';
import TagsInputRoot from '../../../../src/forms/tags-input/components/TagsInputRoot.vue';
import Toggle from '../../../../src/forms/toggle/components/Toggle.vue';
import ToggleGroupItem from '../../../../src/forms/toggle-group/components/ToggleGroupItem.vue';
import ToggleGroupRoot from '../../../../src/forms/toggle-group/components/ToggleGroupRoot.vue';
import ToastAction from '../../../../src/feedback/toast/components/ToastAction.vue';
import ToastAnnounceExclude from '../../../../src/feedback/toast/components/ToastAnnounceExclude.vue';
import ToastClose from '../../../../src/feedback/toast/components/ToastClose.vue';
import ToastDescription from '../../../../src/feedback/toast/components/ToastDescription.vue';
import ToastProvider from '../../../../src/feedback/toast/components/ToastProvider.vue';
import ToastRoot from '../../../../src/feedback/toast/components/ToastRoot.vue';
import ToastTitle from '../../../../src/feedback/toast/components/ToastTitle.vue';
import ToastViewport from '../../../../src/feedback/toast/components/ToastViewport.vue';
import TreeItem from '../../../../src/navigation/tree/components/TreeItem.vue';
import TreeRoot from '../../../../src/navigation/tree/components/TreeRoot.vue';
import TreeVirtualizer from '../../../../src/navigation/tree/components/TreeVirtualizer.vue';
import AutocompleteClear from '../../../../src/selection/autocomplete/components/AutocompleteClear.vue';
import AutocompleteContent from '../../../../src/selection/autocomplete/components/AutocompleteContent.vue';
import AutocompleteInput from '../../../../src/selection/autocomplete/components/AutocompleteInput.vue';
import AutocompleteItem from '../../../../src/selection/autocomplete/components/AutocompleteItem.vue';
import AutocompleteRoot from '../../../../src/selection/autocomplete/components/AutocompleteRoot.vue';
import CarouselAutoplayToggle from '../../../../src/display/carousel/components/CarouselAutoplayToggle.vue';
import CarouselIndicator from '../../../../src/display/carousel/components/CarouselIndicator.vue';
import CarouselNext from '../../../../src/display/carousel/components/CarouselNext.vue';
import CarouselPrev from '../../../../src/display/carousel/components/CarouselPrev.vue';
import CarouselRoot from '../../../../src/display/carousel/components/CarouselRoot.vue';
import CarouselSlide from '../../../../src/display/carousel/components/CarouselSlide.vue';
import CarouselTrack from '../../../../src/display/carousel/components/CarouselTrack.vue';
import CarouselViewport from '../../../../src/display/carousel/components/CarouselViewport.vue';
import CarouselVirtualizer from '../../../../src/display/carousel/components/CarouselVirtualizer.vue';
import ColorPickerEyeDropper from '../../../../src/color/color-picker/components/ColorPickerEyeDropper.vue';
import ColorPickerRoot from '../../../../src/color/color-picker/components/ColorPickerRoot.vue';
import ColorPickerTrigger from '../../../../src/color/color-picker/components/ColorPickerTrigger.vue';
import ColorSwatch from '../../../../src/color/color-swatch/components/ColorSwatch.vue';
import ColorSwatchPickerItem from '../../../../src/color/color-swatch-picker/components/ColorSwatchPickerItem.vue';
import ColorSwatchPickerRoot from '../../../../src/color/color-swatch-picker/components/ColorSwatchPickerRoot.vue';
import DateFieldRoot from '../../../../src/forms/date-field/components/DateFieldRoot.vue';
import DateFieldSegment from '../../../../src/forms/date-field/components/DateFieldSegment.vue';
import DateRangeFieldRoot from '../../../../src/forms/date-range-field/components/DateRangeFieldRoot.vue';
import DateRangeFieldSegment from '../../../../src/forms/date-range-field/components/DateRangeFieldSegment.vue';
import DateRangePickerRoot from '../../../../src/display/date-range-picker/components/DateRangePickerRoot.vue';
import DateRangePickerTrigger from '../../../../src/display/date-range-picker/components/DateRangePickerTrigger.vue';
import FieldDescription from '../../../../src/forms/field/components/FieldDescription.vue';
import FieldError from '../../../../src/forms/field/components/FieldError.vue';
import FieldLabel from '../../../../src/forms/field/components/FieldLabel.vue';
import FieldRoot from '../../../../src/forms/field/components/FieldRoot.vue';
import FileDropClear from '../../../../src/forms/file-drop/components/FileDropClear.vue';
import FileDropDropzone from '../../../../src/forms/file-drop/components/FileDropDropzone.vue';
import FileDropRoot from '../../../../src/forms/file-drop/components/FileDropRoot.vue';
import FileDropTrigger from '../../../../src/forms/file-drop/components/FileDropTrigger.vue';
import FormReset from '../../../../src/forms/form/components/FormReset.vue';
import FormRoot from '../../../../src/forms/form/components/FormRoot.vue';
import FormSubmit from '../../../../src/forms/form/components/FormSubmit.vue';
import RangeCalendarCellTrigger from '../../../../src/display/range-calendar/components/RangeCalendarCellTrigger.vue';
import RangeCalendarNext from '../../../../src/display/range-calendar/components/RangeCalendarNext.vue';
import RangeCalendarPrev from '../../../../src/display/range-calendar/components/RangeCalendarPrev.vue';
import RangeCalendarRoot from '../../../../src/display/range-calendar/components/RangeCalendarRoot.vue';
import RatingItem from '../../../../src/forms/rating/components/RatingItem.vue';
import RatingRoot from '../../../../src/forms/rating/components/RatingRoot.vue';
import RepeaterAdd from '../../../../src/forms/repeater/components/RepeaterAdd.vue';
import RepeaterItem from '../../../../src/forms/repeater/components/RepeaterItem.vue';
import RepeaterRemove from '../../../../src/forms/repeater/components/RepeaterRemove.vue';
import RepeaterRoot from '../../../../src/forms/repeater/components/RepeaterRoot.vue';
import SliderAreaRoot from '../../../../src/forms/slider-area/components/SliderAreaRoot.vue';
import SliderAreaThumb from '../../../../src/forms/slider-area/components/SliderAreaThumb.vue';
import SortableItem from '../../../../src/utilities/sortable/components/SortableItem.vue';
import SortableRoot from '../../../../src/utilities/sortable/components/SortableRoot.vue';
import TagGroupItem from '../../../../src/forms/tag-group/components/TagGroupItem.vue';
import TagGroupList from '../../../../src/forms/tag-group/components/TagGroupList.vue';
import TagGroupRemove from '../../../../src/forms/tag-group/components/TagGroupRemove.vue';
import TagGroupRoot from '../../../../src/forms/tag-group/components/TagGroupRoot.vue';
import TimeRangeFieldRoot from '../../../../src/forms/time-range-field/components/TimeRangeFieldRoot.vue';
import TimeRangeFieldSegment from '../../../../src/forms/time-range-field/components/TimeRangeFieldSegment.vue';
import VirtualListContent from '../../../../src/display/virtual-list/components/VirtualListContent.vue';
import VirtualListRoot from '../../../../src/display/virtual-list/components/VirtualListRoot.vue';

const sampleDate = new Date(2026, 5, 10);
const sampleMonth = new Date(2026, 5, 1);
</script>

<template>
  <div>
  <form aria-label="Scoped">
    <SwitchRoot class="scoped" name="a" aria-label="With input">
      <SwitchThumb class="scoped" />
    </SwitchRoot>
    <SwitchRoot class="scoped" aria-label="Without input" />
    <CheckboxGroupRoot class="scoped" name="b" :default-value="['b']" aria-label="Group">
      <CheckboxRoot class="scoped" value="b" aria-label="Checkbox">
        <CheckboxIndicator class="scoped" />
      </CheckboxRoot>
    </CheckboxGroupRoot>
    <Toggle class="scoped" name="t" aria-label="Toggle with input" />
    <Toggle class="scoped" aria-label="Toggle without input" />
    <ToggleGroupRoot class="scoped" name="g" default-value="a" aria-label="Toggle group">
      <ToggleGroupItem class="scoped" value="a" aria-label="Item" />
    </ToggleGroupRoot>
    <RadioGroupRoot class="scoped" name="r" default-value="a" aria-label="Radio group">
      <RadioGroupItem class="scoped" value="a" aria-label="Radio item">
        <RadioGroupIndicator class="scoped" />
      </RadioGroupItem>
    </RadioGroupRoot>
    <Radio class="scoped" name="s" aria-label="Radio" />
    <SliderRoot class="scoped" name="v" :default-value="[30]">
      <SliderTrack class="scoped">
        <SliderRange class="scoped" />
      </SliderTrack>
      <SliderThumb class="scoped" aria-label="Slider" />
    </SliderRoot>
    <NumberFieldRoot class="scoped" name="n" :default-value="1">
      <NumberFieldDecrement class="scoped" />
      <NumberFieldInput class="scoped" aria-label="Number" />
      <NumberFieldIncrement class="scoped" />
    </NumberFieldRoot>
    <EditableRoot class="scoped" name="e" default-value="x">
      <EditableArea class="scoped">
        <EditablePreview class="scoped" />
        <EditableInput class="scoped" aria-label="E" />
      </EditableArea>
      <EditableEditTrigger class="scoped" />
      <EditableSubmitTrigger class="scoped" />
      <EditableCancelTrigger class="scoped" />
    </EditableRoot>
    <AccordionRoot class="scoped" default-value="a">
      <AccordionItem class="scoped" value="a">
        <AccordionHeader class="scoped">
          <AccordionTrigger class="scoped">
            A
          </AccordionTrigger>
        </AccordionHeader>
        <AccordionContent class="scoped">
          Body
        </AccordionContent>
      </AccordionItem>
    </AccordionRoot>
    <Label class="scoped" for="scoped-x">
      X
    </Label>
    <StepperRoot class="scoped" aria-label="Steps">
      <StepperItem class="scoped" :step="1">
        <StepperTrigger class="scoped">
          <StepperIndicator class="scoped" />
        </StepperTrigger>
        <StepperTitle class="scoped">
          One
        </StepperTitle>
        <StepperDescription class="scoped">
          First
        </StepperDescription>
        <StepperSeparator class="scoped" />
      </StepperItem>
    </StepperRoot>
    <TagsInputRoot class="scoped" name="t" :default-value="['a']">
      <TagsInputItem class="scoped" value="a">
        <TagsInputItemText class="scoped" />
        <TagsInputItemDelete class="scoped" />
      </TagsInputItem>
      <TagsInputInput class="scoped" aria-label="Tags" />
      <TagsInputClear class="scoped" />
    </TagsInputRoot>
    <PinInputRoot class="scoped" name="pin" :length="2" aria-label="Pin">
      <PinInputInput class="scoped" :index="0" />
      <PinInputInput class="scoped" :index="1" />
    </PinInputRoot>
    <CollapsibleRoot class="scoped" default-open>
      <CollapsibleTrigger class="scoped">
        More
      </CollapsibleTrigger>
      <CollapsibleContent class="scoped">
        Text
      </CollapsibleContent>
    </CollapsibleRoot>
    <TabsRoot class="scoped" default-value="a">
      <TabsList class="scoped" aria-label="Tabs">
        <TabsTrigger class="scoped" value="a">
          A
        </TabsTrigger>
        <TabsIndicator class="scoped" />
      </TabsList>
      <TabsContent class="scoped" value="a">
        Panel
      </TabsContent>
    </TabsRoot>
    <PopperRoot>
      <PopperAnchor class="scoped" />
      <!-- Content excluded: its attributes go to the inner element, the scope id to the positioned wrapper. -->
      <PopperContent>
        <PopperArrow class="scoped" />
      </PopperContent>
    </PopperRoot>
    <DrawerRoot default-open :modal="false">
      <DrawerContent class="scoped">
        <DrawerHandle class="scoped" />
      </DrawerContent>
    </DrawerRoot>
    <AlertDialogRoot default-open>
      <AlertDialogContent class="scoped">
        <AlertDialogCancel class="scoped">
          Cancel
        </AlertDialogCancel>
        <AlertDialogAction class="scoped">
          OK
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialogRoot>
    <DialogRoot default-open :modal="false">
      <DialogTrigger class="scoped">
        Open
      </DialogTrigger>
      <DialogPortal disabled>
        <DialogOverlay class="scoped" />
        <DialogContent class="scoped">
          <DialogTitle class="scoped">
            Title
          </DialogTitle>
          <DialogDescription class="scoped">
            Text
          </DialogDescription>
          <DialogClose class="scoped">
            Close
          </DialogClose>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
    <PopoverRoot default-open>
      <PopoverTrigger class="scoped">
        Open
      </PopoverTrigger>
      <PopoverAnchor class="scoped" />
      <!-- Content excluded, as for the popper. After the dialog and without taking focus: either non-modal overlay closes when focus goes to the other. -->
      <PopoverContent @open-auto-focus.prevent>
        <PopoverClose class="scoped">
          Done
        </PopoverClose>
      </PopoverContent>
    </PopoverRoot>
    <HoverCardRoot>
      <HoverCardTrigger class="scoped" href="#ada">
        Ada
      </HoverCardTrigger>
    </HoverCardRoot>
    <TooltipRoot>
      <TooltipTrigger class="scoped">
        Save
      </TooltipTrigger>
    </TooltipRoot>
    <DropdownMenuRoot>
      <DropdownMenuTrigger class="scoped">
        Options
      </DropdownMenuTrigger>
    </DropdownMenuRoot>
    <ContextMenuRoot>
      <ContextMenuTrigger class="scoped">
        Canvas
      </ContextMenuTrigger>
    </ContextMenuRoot>
    <MenubarRoot class="scoped">
      <MenubarMenu value="file">
        <MenubarTrigger class="scoped">
          File
        </MenubarTrigger>
      </MenubarMenu>
    </MenubarRoot>
    <ToolbarRoot class="scoped" aria-label="Editor">
      <ToolbarButton class="scoped">
        Cut
      </ToolbarButton>
      <ToolbarSeparator class="scoped" />
      <ToolbarToggleGroup class="scoped" aria-label="Align">
        <ToolbarToggleItem class="scoped" value="left">
          Left
        </ToolbarToggleItem>
      </ToolbarToggleGroup>
      <ToolbarLink class="scoped" href="#help">
        Help
      </ToolbarLink>
    </ToolbarRoot>
    <NavigationMenuRoot class="scoped" default-value="p">
      <NavigationMenuList>
        <NavigationMenuItem class="scoped" value="p">
          <NavigationMenuTrigger class="scoped">
            Products
          </NavigationMenuTrigger>
        </NavigationMenuItem>
        <NavigationMenuItem class="scoped" value="docs">
          <NavigationMenuLink class="scoped" href="#docs">
            Docs
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport class="scoped" />
      <NavigationMenuSub class="scoped" />
    </NavigationMenuRoot>
    <MenuRoot default-open :modal="false">
      <!-- Content excluded, as for the popper; auto-focus prevented so the non-modal popover above stays open. -->
      <MenuContent @open-auto-focus.prevent>
        <MenuGroup class="scoped">
          <MenuLabel class="scoped">
            Actions
          </MenuLabel>
          <MenuItem class="scoped">
            Cut
          </MenuItem>
          <MenuCheckboxItem class="scoped" default-checked>
            <MenuItemIndicator class="scoped">
              ✓
            </MenuItemIndicator>
            Grid
          </MenuCheckboxItem>
        </MenuGroup>
        <MenuSeparator class="scoped" />
        <MenuRadioGroup class="scoped" default-value="a">
          <MenuRadioItem class="scoped" value="a">
            <MenuItemIndicator class="scoped">
              •
            </MenuItemIndicator>
            One
          </MenuRadioItem>
        </MenuRadioGroup>
        <MenuSub>
          <MenuSubTrigger class="scoped">
            More
          </MenuSubTrigger>
        </MenuSub>
      </MenuContent>
    </MenuRoot>
    <ListboxRoot class="scoped" default-value="a">
      <ListboxFilter class="scoped" aria-label="Search" />
      <ListboxContent class="scoped" aria-label="List">
        <ListboxGroup class="scoped">
          <ListboxGroupLabel class="scoped">
            Group
          </ListboxGroupLabel>
          <ListboxItem class="scoped" value="a">
            A
            <ListboxItemIndicator class="scoped">
              ✓
            </ListboxItemIndicator>
          </ListboxItem>
        </ListboxGroup>
      </ListboxContent>
    </ListboxRoot>
    <CommandRoot class="scoped" default-value="a">
      <CommandInput class="scoped" />
      <CommandCancel class="scoped">
        Clear
      </CommandCancel>
      <CommandList class="scoped">
        <CommandGroup class="scoped">
          <CommandGroupLabel class="scoped">
            Actions
          </CommandGroupLabel>
          <CommandItem class="scoped" value="a">
            Open
            <CommandItemIndicator class="scoped">
              ✓
            </CommandItemIndicator>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator class="scoped" />
      </CommandList>
    </CommandRoot>
    <CommandRoot default-search-term="zzz">
      <CommandList>
        <CommandEmpty class="scoped">
          Empty
        </CommandEmpty>
        <CommandLoading class="scoped">
          Loading
        </CommandLoading>
      </CommandList>
    </CommandRoot>
    <SelectRoot default-open :modal="false" default-value="a">
      <SelectTrigger class="scoped" aria-label="Pick">
        <SelectValue class="scoped" />
        <SelectIcon class="scoped" />
      </SelectTrigger>
      <SelectPortal disabled>
        <!-- Content excluded, as for the popper; auto-focus prevented so non-modal overlays above stay open. -->
        <SelectContent position="popper" @open-auto-focus.prevent>
          <SelectViewport class="scoped">
            <SelectGroup class="scoped">
              <SelectLabel class="scoped">
                Group
              </SelectLabel>
              <SelectItem class="scoped" value="a">
                <SelectItemText class="scoped">
                  Alpha
                </SelectItemText>
                <SelectItemIndicator class="scoped">
                  ✓
                </SelectItemIndicator>
              </SelectItem>
            </SelectGroup>
            <SelectSeparator class="scoped" />
          </SelectViewport>
          <SelectArrow class="scoped" />
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
    <ComboboxRoot default-open default-value="a">
      <ComboboxAnchor class="scoped">
        <ComboboxInput class="scoped" aria-label="Combo" />
        <ComboboxCancel class="scoped">
          x
        </ComboboxCancel>
        <ComboboxTrigger class="scoped">
          v
        </ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxPortal disabled>
        <ComboboxContent @focus-outside.prevent>
          <ComboboxViewport class="scoped">
            <ComboboxEmpty class="scoped" always>
              Empty
            </ComboboxEmpty>
            <ComboboxGroup class="scoped">
              <ComboboxLabel class="scoped">
                Group
              </ComboboxLabel>
              <ComboboxItem class="scoped" value="a" text-value="Alpha">
                Alpha
                <ComboboxItemIndicator class="scoped">
                  ✓
                </ComboboxItemIndicator>
              </ComboboxItem>
            </ComboboxGroup>
            <ComboboxSeparator class="scoped" />
          </ComboboxViewport>
          <ComboboxArrow class="scoped" />
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
    <ComboboxRoot default-open>
      <ComboboxPortal disabled>
        <ComboboxContent @focus-outside.prevent>
          <ComboboxViewport>
            <ComboboxVirtualizer class="scoped" :options="['a']" />
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
    <PaginationRoot class="scoped" :total="100" :page-size="10" :default-page="5">
      <PaginationList class="scoped">
        <PaginationFirst class="scoped" />
        <PaginationPrev class="scoped" />
        <PaginationListItem class="scoped" :value="5" />
        <PaginationEllipsis class="scoped" />
        <PaginationNext class="scoped" />
        <PaginationLast class="scoped" />
      </PaginationList>
    </PaginationRoot>
    <TreeRoot
      v-slot="{ flatItems }"
      class="scoped"
      aria-label="Files"
      :items="[{ key: 'a', label: 'A' }]"
      :get-key="(item) => item.key"
    >
      <TreeItem
        v-for="item in flatItems"
        :key="item.key"
        class="scoped"
        :item="item"
      >
        {{ item.value.label }}
      </TreeItem>
    </TreeRoot>
    <TreeRoot
      as="div"
      aria-label="Virtual files"
      :items="[{ key: 'v', label: 'V' }]"
      :get-key="(item) => item.key"
    >
      <TreeVirtualizer class="scoped" />
    </TreeRoot>
    <!-- AspectRatio excluded from .scoped: fallthrough attributes go to the inner content element, the scope id to the ratio wrapper. -->
    <AspectRatio :ratio="16 / 9">
      <span>16:9</span>
    </AspectRatio>
    <AvatarRoot class="scoped">
      <AvatarImage class="scoped" src="" alt="Ada" />
      <AvatarFallback class="scoped">
        AL
      </AvatarFallback>
    </AvatarRoot>
    <CalendarRoot class="scoped" :default-placeholder="new Date(2026, 5, 1)">
      <CalendarHeader class="scoped">
        <CalendarPrev class="scoped" />
        <CalendarHeading class="scoped" />
        <CalendarNext class="scoped" />
      </CalendarHeader>
      <CalendarGrid class="scoped" :month="new Date(2026, 5, 1)">
        <CalendarGridHead class="scoped">
          <CalendarGridRow class="scoped">
            <CalendarHeadCell class="scoped">
              Su
            </CalendarHeadCell>
          </CalendarGridRow>
        </CalendarGridHead>
        <CalendarGridBody class="scoped">
          <CalendarGridRow>
            <CalendarCell class="scoped" :date="new Date(2026, 5, 15)">
              <CalendarCellTrigger class="scoped" :day="new Date(2026, 5, 15)" :month="new Date(2026, 5, 1)" />
            </CalendarCell>
          </CalendarGridRow>
        </CalendarGridBody>
      </CalendarGrid>
    </CalendarRoot>
    <DatePickerRoot class="scoped" default-open name="dp" required :default-placeholder="new Date(2026, 5, 1)">
      <DatePickerAnchor class="scoped">
        <DatePickerField class="scoped" aria-label="Plain date" />
        <DatePickerFieldRoot class="scoped" label="Date">
          <DatePickerFieldSegment class="scoped" part="day" />
          <DatePickerFieldSegment class="scoped" part="literal" value="/" />
        </DatePickerFieldRoot>
        <DatePickerTrigger class="scoped">
          Pick
        </DatePickerTrigger>
      </DatePickerAnchor>
      <DatePickerPortal disabled>
        <!-- Content excluded, as for the popper; auto-focus and focus-outside prevented so non-modal overlays stay open. -->
        <DatePickerContent @open-auto-focus.prevent @focus-outside.prevent>
          <DatePickerCalendar class="scoped" />
          <DatePickerClose class="scoped">
            Done
          </DatePickerClose>
          <DatePickerArrow class="scoped" />
        </DatePickerContent>
      </DatePickerPortal>
    </DatePickerRoot>
    <ProgressRoot class="scoped" :model-value="40" accessible-label="Upload">
      <ProgressIndicator class="scoped" />
    </ProgressRoot>
    <QrCodeRoot class="scoped" value="hi" label="QR">
      <QrCodeBackground class="scoped" />
      <QrCodeCells class="scoped" />
      <QrCodeMarker class="scoped" corner="top-left" />
      <QrCodeMarkers class="scoped" />
      <QrCodeLogo class="scoped" />
    </QrCodeRoot>
    <ScrollAreaRoot class="scoped" type="always" style="width: 80px; height: 80px;">
      <ScrollAreaViewport class="scoped" style="width: 100%; height: 100%;">
        <div style="width: 160px; height: 160px;">
          Scroll
        </div>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar class="scoped" orientation="vertical" style="width: 10px;">
        <ScrollAreaThumb class="scoped" force-mount />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollbar orientation="horizontal" style="height: 10px;">
        <ScrollAreaThumb force-mount />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollbarGlimpse class="scoped" orientation="vertical" force-mount style="width: 10px;" />
      <ScrollAreaCorner class="scoped" />
    </ScrollAreaRoot>
    <Separator class="scoped" />
    <ToastProvider :duration="Infinity">
      <ToastViewport class="scoped">
        <ToastRoot class="scoped">
          <ToastTitle class="scoped">
            Saved
          </ToastTitle>
          <ToastDescription class="scoped">
            Stored
          </ToastDescription>
          <ToastAnnounceExclude class="scoped">
            2s ago
          </ToastAnnounceExclude>
          <ToastAction class="scoped" alt-text="Undo save">
            Undo
          </ToastAction>
          <ToastClose class="scoped" aria-label="Dismiss">
            ×
          </ToastClose>
        </ToastRoot>
      </ToastViewport>
    </ToastProvider>
    <HueSliderRoot class="scoped">
      <HueSliderThumb class="scoped" />
    </HueSliderRoot>
    <AlphaSliderRoot class="scoped">
      <AlphaSliderThumb class="scoped" />
    </AlphaSliderRoot>
    <ColorAreaRoot class="scoped">
      <ColorAreaThumb class="scoped" />
    </ColorAreaRoot>
    <ColorFieldRoot class="scoped">
      <ColorFieldLabel class="scoped">
        Color
      </ColorFieldLabel>
      <ColorFieldSwatch class="scoped" />
      <ColorFieldInput class="scoped" />
    </ColorFieldRoot>
    <HistogramRoot class="scoped" :data="[1, 2, 3]">
      <HistogramBars class="scoped" />
    </HistogramRoot>
    <CompareSliderRoot class="scoped">
      <CompareSliderBefore class="scoped" />
      <CompareSliderAfter class="scoped" />
      <CompareSliderDivider class="scoped" />
      <CompareSliderHandle class="scoped" />
    </CompareSliderRoot>
    <AngleDialRoot class="scoped">
      <AngleDialThumb class="scoped" />
    </AngleDialRoot>
    <LevelsRoot class="scoped">
      <LevelsTrack class="scoped">
        <LevelsThumb class="scoped" kind="black" />
      </LevelsTrack>
      <LevelsHandleValue class="scoped" kind="black" />
    </LevelsRoot>
    <ViewportRoot class="scoped">
      <template #surface>
        <ViewportSurface class="scoped">
          <ViewportContent class="scoped">
            Box
          </ViewportContent>
        </ViewportSurface>
      </template>
    </ViewportRoot>
    <CanvasStageRoot class="scoped">
      <template #surface>
        <CanvasStagePane class="scoped">
          <CanvasStageContent class="scoped">
            Img
          </CanvasStageContent>
        </CanvasStagePane>
        <CanvasStageZoomIndicator class="scoped" />
      </template>
    </CanvasStageRoot>
    <CropRoot class="scoped" :default-value="{ x: 0.1, y: 0.1, width: 0.5, height: 0.5 }">
      <CropOverlay class="scoped" />
      <CropArea class="scoped">
        <CropGrid class="scoped" />
        <CropHandle class="scoped" position="right" />
      </CropArea>
    </CropRoot>
    <TransformBoxRoot class="scoped">
      <TransformBoxHandle class="scoped" position="right" />
      <TransformBoxRotateHandle class="scoped" />
      <TransformBoxStatus class="scoped" />
    </TransformBoxRoot>
    <GradientEditorRoot
      class="scoped"
      :default-value="[{ id: 'a', position: 0, color: '#ff0000' }, { id: 'b', position: 1, color: '#0000ff' }]"
      default-selected-id="a"
    >
      <GradientEditorTrack class="scoped">
        <GradientEditorStops v-slot="{ stop }" class="scoped">
          <GradientEditorStop v-if="stop" class="scoped" :stop-id="stop.id" />
        </GradientEditorStops>
      </GradientEditorTrack>
      <GradientEditorAngle class="scoped" />
      <GradientEditorColorEditor class="scoped" />
    </GradientEditorRoot>
    <CurveEditorRoot
      v-slot="{ anchors }"
      class="scoped"
      interpolation="bezier"
      :default-value="[{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 1, y: 1 }]"
    >
      <svg width="60" height="60">
        <CurveEditorGrid class="scoped" />
        <CurveEditorCurve class="scoped" />
      </svg>
      <CurveEditorPoint class="scoped" :anchor="anchors[0]!" />
      <CurveEditorHandle class="scoped" :anchor="anchors[0]!" side="out" />
    </CurveEditorRoot>
    <TimeRulerRoot class="scoped" :duration="60">
      <TimeRulerTick class="scoped" :tick="{ value: 0, px: 0, major: true, label: '0:00' }" />
      <TimeRulerLabel class="scoped" :tick="{ value: 0, px: 0, major: true, label: '0:00' }" />
      <TimeRulerCursor class="scoped" :time="0" />
      <TimeRulerScreenReaderSummary class="scoped" />
    </TimeRulerRoot>
    <WaveformRoot
      class="scoped"
      :peaks="[0.2, 0.8, 0.5]"
      :duration="10"
      :default-regions="[{ id: 'r1', start: 1, end: 4 }]"
    >
      <WaveformBars class="scoped" />
      <WaveformPath class="scoped" />
      <WaveformCursor class="scoped" />
      <WaveformRegion class="scoped" region-id="r1">
        <WaveformRegionHandle class="scoped" edge="start" />
      </WaveformRegion>
      <WaveformSelectionPreview class="scoped" />
    </WaveformRoot>
    <WaveformRoot :duration="0">
      <WaveformEmpty class="scoped" />
    </WaveformRoot>
    <TimelineRoot
      class="scoped"
      :default-tracks="[{ id: 't1', label: 'Video' }]"
      :default-clips="[{ id: 'c1', trackId: 't1', start: 0, duration: 2 }]"
      :default-markers="[{ id: 'm1', time: 1, label: 'Cue' }]"
    >
      <TimelineRuler class="scoped" />
      <TimelineTracks class="scoped">
        <TimelineTrack class="scoped" track-id="t1">
          <TimelineTrackHeader class="scoped" />
          <TimelineClip class="scoped" clip-id="c1">
            <TimelineClipHandle class="scoped" side="start" />
          </TimelineClip>
        </TimelineTrack>
        <TimelineMarker class="scoped" marker-id="m1" />
        <TimelinePlayhead class="scoped" />
        <TimelineSelection class="scoped" force-mount />
      </TimelineTracks>
    </TimelineRoot>
    <KeyframeTrackRoot
      class="scoped"
      default-selected-id="k1"
      :default-value="[{ id: 'k1', time: 0, value: 0 }, { id: 'k2', time: 1, value: 1 }]"
    >
      <KeyframeTrackSegment class="scoped" keyframe-id="k1" />
      <KeyframeTrackKeyframe class="scoped" keyframe-id="k1" />
      <KeyframeTrackEasingEditor class="scoped" />
    </KeyframeTrackRoot>
    <FlowRoot
      class="scoped"
      :default-nodes="[{ id: 'n1', position: { x: 0, y: 0 }, width: 80, height: 40 }]"
    >
      <template #node-default>
        <FlowHandle class="scoped" type="source" position="right" />
        <!-- FlowNodeResizer (8-handle fragment) and FlowNodeToolbar (Teleport) excluded from .scoped. -->
        <FlowNodeResizer />
        <FlowNodeToolbar />
      </template>
      <FlowBackground class="scoped" />
      <FlowControls class="scoped" />
      <FlowMiniMap class="scoped" />
      <FlowPanel class="scoped" />
    </FlowRoot>
    <FlowRoot
      bare
      :default-nodes="[{ id: 'n1', position: { x: 0, y: 0 } }, { id: 'n2', position: { x: 20, y: 20 } }]"
      :default-edges="[{ id: 'e1', source: 'n1', target: 'n2' }]"
    >
      <FlowPane class="scoped">
        <FlowViewport class="scoped">
          <FlowEdgeRenderer class="scoped" />
          <svg width="20" height="20">
            <FlowConnectionLine class="scoped" force-mount />
            <FlowEdgeItem id="e1" class="scoped" />
          </svg>
          <FlowNodeItem id="n1" class="scoped" />
          <!-- FlowNodeRenderer is a fragment iterating FlowNodeItem. -->
          <FlowNodeRenderer />
        </FlowViewport>
      </FlowPane>
    </FlowRoot>
    <SplitterGroup class="scoped">
      <SplitterPanel class="scoped">A</SplitterPanel>
      <SplitterResizeHandle class="scoped" />
      <SplitterPanel>B</SplitterPanel>
    </SplitterGroup>
    <TimeFieldRoot class="scoped" :default-value="{ hour: 12, minute: 0 }">
      <TimeFieldSegment class="scoped" part="hour">12</TimeFieldSegment>
    </TimeFieldRoot>
    <MaskedInputRoot class="scoped" mask="###-###" default-value="123456">
      <MaskedInputInput class="scoped" />
      <MaskedInputClear class="scoped">x</MaskedInputClear>
    </MaskedInputRoot>
    <CarouselRoot class="scoped" aria-label="Slides">
      <CarouselViewport class="scoped">
        <CarouselTrack class="scoped">
          <CarouselSlide class="scoped">S1</CarouselSlide>
        </CarouselTrack>
      </CarouselViewport>
      <CarouselPrev class="scoped">Prev</CarouselPrev>
      <CarouselNext class="scoped">Next</CarouselNext>
      <CarouselIndicator class="scoped" :index="0">1</CarouselIndicator>
      <CarouselAutoplayToggle class="scoped">Play</CarouselAutoplayToggle>
    </CarouselRoot>
    <CarouselRoot aria-label="Virtual slides">
      <CarouselViewport>
        <CarouselVirtualizer class="scoped" :items="['a', 'b']" :estimate-size="100" />
      </CarouselViewport>
    </CarouselRoot>
    <VirtualListRoot class="scoped" :items="['a', 'b']" :estimate-size="32" style="height: 80px">
      <VirtualListContent class="scoped" />
    </VirtualListRoot>
    <RatingRoot class="scoped" :default-value="3" aria-label="Score">
      <RatingItem class="scoped" :index="1" />
    </RatingRoot>
    <DateFieldRoot class="scoped" :default-value="sampleDate">
      <DateFieldSegment class="scoped" part="year">2026</DateFieldSegment>
    </DateFieldRoot>
    <TimeRangeFieldRoot class="scoped">
      <TimeRangeFieldSegment class="scoped" type="start" part="hour">--</TimeRangeFieldSegment>
    </TimeRangeFieldRoot>
    <DateRangeFieldRoot class="scoped">
      <DateRangeFieldSegment class="scoped" type="start" part="year">yyyy</DateRangeFieldSegment>
    </DateRangeFieldRoot>
    <RangeCalendarRoot class="scoped" :default-placeholder="sampleMonth">
      <RangeCalendarPrev class="scoped">Prev</RangeCalendarPrev>
      <RangeCalendarNext class="scoped">Next</RangeCalendarNext>
      <RangeCalendarCellTrigger class="scoped" :date="sampleDate" :month="sampleMonth">10</RangeCalendarCellTrigger>
    </RangeCalendarRoot>
    <DateRangePickerRoot class="scoped">
      <DateRangePickerTrigger class="scoped">Open</DateRangePickerTrigger>
    </DateRangePickerRoot>
    <ColorSwatch class="scoped" value="#3b82f6" />
    <ColorSwatchPickerRoot class="scoped" default-value="#3b82f6">
      <ColorSwatchPickerItem class="scoped" value="#3b82f6" />
    </ColorSwatchPickerRoot>
    <ColorPickerRoot class="scoped" default-value="#3b82f6">
      <ColorPickerTrigger class="scoped">Pick</ColorPickerTrigger>
      <ColorPickerEyeDropper class="scoped">Dropper</ColorPickerEyeDropper>
    </ColorPickerRoot>
    <SliderAreaRoot class="scoped" :default-value="{ x: 50, y: 50 }">
      <SliderAreaThumb class="scoped" aria-label="Point" />
    </SliderAreaRoot>
    <TagGroupRoot class="scoped">
      <TagGroupList class="scoped">
        <TagGroupItem class="scoped" value="vue">
          Vue
          <TagGroupRemove class="scoped">x</TagGroupRemove>
        </TagGroupItem>
      </TagGroupList>
    </TagGroupRoot>
    <AutocompleteRoot class="scoped" :options="['Vue']" default-open>
      <AutocompleteInput class="scoped" aria-label="Tech" />
      <AutocompleteClear class="scoped">x</AutocompleteClear>
      <AutocompleteContent>
        <AutocompleteItem class="scoped" :option="{ value: 'Vue', label: 'Vue' }" :index="0" />
      </AutocompleteContent>
    </AutocompleteRoot>
    <FieldRoot class="scoped" name="email" error="Invalid">
      <FieldLabel class="scoped">Email</FieldLabel>
      <FieldDescription class="scoped">Help</FieldDescription>
      <FieldError class="scoped" />
    </FieldRoot>
    <RepeaterRoot class="scoped" :default-value="['a']">
      <RepeaterItem class="scoped" :index="0">
        <RepeaterRemove class="scoped">x</RepeaterRemove>
      </RepeaterItem>
      <RepeaterAdd class="scoped">+</RepeaterAdd>
    </RepeaterRoot>
    <FileDropRoot class="scoped">
      <FileDropDropzone class="scoped">Drop</FileDropDropzone>
      <FileDropTrigger class="scoped">Browse</FileDropTrigger>
      <FileDropClear class="scoped">Clear</FileDropClear>
    </FileDropRoot>
    <SortableRoot class="scoped" :default-value="['a']">
      <SortableItem class="scoped" :index="0">A</SortableItem>
    </SortableRoot>
  </form>
  <FormRoot class="scoped" :initial-values="{ a: '' }">
    <FormSubmit class="scoped">Go</FormSubmit>
    <FormReset class="scoped">Reset</FormReset>
  </FormRoot>
  </div>
</template>

<style scoped>
.scoped { outline: 3px solid red; }
</style>
