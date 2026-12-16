import { GivingContent } from './GivingContent';
import commonUtils from '../../lib/commonUtils';

export const Giving = () => {
  commonUtils.setTitleAndScroll('Offering', window.screen.width);
  return (<GivingContent />);
};

