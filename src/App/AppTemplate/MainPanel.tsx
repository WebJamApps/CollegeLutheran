import { Footer } from './Footer';
import { HeaderSection } from './HeaderSection';

export function MainPanel({ children, onClick, onKeyPress }:any) {
  return (
    <div className="main-panel">
      <span
        onClick={onClick}
        onKeyPress={onKeyPress}
        id="mobilemenutoggle"
        aria-label="Toggle menu"
        tabIndex={0}
        role="button"
      >
        <i className="fas fa-bars" />
      </span>
      <div className="mainPanel">
        <div className="swipe-area" />
        <HeaderSection />
        {/* One main landmark for the page and its footer: #contentBlock is the
            phone scroll container, so the footer cannot leave it to carry its
            own contentinfo label (CollegeLutheran#871). */}
        <div style={{ width: 'auto' }} id="contentBlock" className="content-block" role="main">
          {children}
          <Footer />
        </div>
      </div>
    </div>
  );
}
