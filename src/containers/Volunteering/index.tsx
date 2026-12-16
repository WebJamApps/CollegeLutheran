import DefaultVolunteeringContent from './VolunteeringContent';
import commonUtils from '../../lib/commonUtils';

export function Volunteering() {
  commonUtils.setTitleAndScroll('Volunteering', window.screen.width);
  return (<DefaultVolunteeringContent />);
}
