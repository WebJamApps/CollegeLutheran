import DefaultPlannedGivingContent from './PlannedGivingContent';
import commonUtils from '../../lib/commonUtils';

export function PlannedGiving() {
  commonUtils.setTitleAndScroll('Planned Giving', window.screen.width);
  return (<DefaultPlannedGivingContent />);
}
