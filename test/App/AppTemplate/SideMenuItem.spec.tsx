import {
  ContinueMenuItem, MakeLink, checkIsAllowed, setBulletin, sortBulletins, SideMenuItem,
} from 'src/App/AppTemplate/SideMenuItem';
import {
  fireEvent, render, screen, within,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ContentContext } from 'src/providers/Content.provider';
import { menuItems } from 'src/App/AppTemplate/menuConfig';

const mockLocation = { pathname: '/staff' };

vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
  useDispatch: vi.fn(),
}));
interface IMockLinkProps {
  to: string;
  children?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

vi.mock('react-router-dom', () => ({
  useLocation: () => mockLocation,
  Link: ({
    to, children, onClick, className,
  }: IMockLinkProps) => (
    <a href={to} onClick={onClick} className={className}>
      {children}
    </a>
  ),
}));

const mockContentContext: Partial<React.ContextType<typeof ContentContext>> = {
  news: { newsContent: [] },
  getNews: vi.fn(),
  content: {
    homePage: {
      title: '', _id: '', type: '', comments: '',
    },
    youthPage: {
      title: '', _id: '', type: '', comments: '',
    },
    habitatPage: {
      title: '', _id: '', type: '', comments: '',
    },
    stewardshipPage: {
      title: '', _id: '', type: '', comments: '',
    },
    headerLineContent: null,
    eventPage: null,
  },
  setContent: vi.fn(),
  getContent: vi.fn(),
  pictures: {
    musicPics: [],
    familyPics: [],
    youthPics: [],
    habitatPics: [],
    otherPics: [],
  },
  setPictures: vi.fn(),
  getPictures: vi.fn(),
  setHeaderLine: vi.fn(),
  getHeaderLine: vi.fn(),
};

const renderWithProviders = (ui: React.ReactElement) => render(
  <GoogleOAuthProvider clientId="">
    <ContentContext.Provider value={mockContentContext as React.ContextType<typeof ContentContext>}>
      {ui}
    </ContentContext.Provider>
  </GoogleOAuthProvider>,
);

describe('SideMenuItem', () => {
  beforeEach(() => {
    mockLocation.pathname = '/staff';
  });

  it('sorts bulletins in order', () => {
    const bulletins = [{
      type: '1', _id: 'a', title: 'b1', created_at: '2023-05-16T10:30:00Z',
    },
    {
      type: '3', _id: 'c', title: 'b3', created_at: '2023-07-16T10:30:00Z',
    },
    {
      type: '2', _id: 'b', title: 'b2', created_at: '2023-06-16T10:30:00Z',
    }];
    sortBulletins(bulletins);
    expect(bulletins[0]._id).toBe('c');
    expect(bulletins[1]._id).toBe('b');
    expect(bulletins[2]._id).toBe('a');
  });
  it('sets bulletins', () => {
    const mItem = {
      classname: '', type: '', iconClass: '', link: '', name: '',
    };
    const books = [
      { comments: 'worshipbulletin', url: 'https://example.com/bulletin1' },
      { comments: 'worshipbulletin', url: 'https://example.com/bulletin2' },
    ];
    const newMItem = setBulletin(mItem, books);
    expect(newMItem.link).toBe('https://example.com/bulletin1');
  });
  it('sets link to empty string when no bulletins', () => {
    const mItem = {
      classname: '', type: '', iconClass: '', link: '', name: '',
    };
    const books = [
      { comments: 'worshipbulletin' },
      { comments: 'worshipbulletin' },
    ];
    const result = setBulletin(mItem, books);
    expect(result.link).toBe('');
  });
  it('shows login button when on staff page and not already authenticated', () => {
    const props = {
      menu: {
        classname: '', type: 'googleLogin', iconClass: '', link: '', name: '',
      },
      index: 1,
      auth: {
        isAuthenticated: false,
        error: '',
        token: '',
        user: {
          userType: '',
          email: '',
        },
      },
      pathname: '/staff',
      handleClose: vi.fn(),
    };
    const { container } = render(<GoogleOAuthProvider clientId=""><ContinueMenuItem {...props} /></GoogleOAuthProvider>);
    expect(container.firstChild?.nodeName).toBe('DIV');
  });
  it('shows logout button when authenticated', () => {
    const props = {
      menu: {
        classname: '', type: 'googleLogout', iconClass: '', link: '', name: '',
      },
      index: 1,
      auth: {
        isAuthenticated: true,
        error: '',
        token: '',
        user: {
          userType: '',
          email: '',
        },
      },
      pathname: '',
      handleClose: vi.fn(),
    };
    const { container } = render(<GoogleOAuthProvider clientId=""><ContinueMenuItem {...props} /></GoogleOAuthProvider>);
    expect(container.firstChild?.nodeName).toBe('DIV');
  });
  it('renders anchor when type is not link', () => {
    const menu = {
      classname: '', type: '', iconClass: '', link: '/some-url', name: '', text: 'nav-link',
    };
    const index = 0;
    const type = '';
    const handleClose = vi.fn();
    const { container } = render(<MakeLink menu={menu} index={index} type={type} handleClose={handleClose} />);
    expect(container).toMatchSnapshot();
  });
  it('returns null when path and menu link are staff', () => {
    const menu = {
      auth: true, classname: '', type: '', iconClass: '', link: '', name: '',
    };
    const auth = {
      isAuthenticated: true, user: { userType: 'admin', email: '' }, error: '', token: '',
    };
    const userRoles = ['', ''];
    const result = checkIsAllowed(menu, auth, userRoles);
    expect(result).toBe(false);
  });
  it('renders a collapsed group and toggles open/closed on click', () => {
    mockLocation.pathname = '/';
    const groupMenu = {
      classname: 'about-us',
      type: 'group',
      iconClass: 'fas fa-church',
      link: '',
      name: 'About Us',
      children: [
        {
          classname: '',
          type: 'link',
          iconClass: 'fas fa-arrows-alt',
          link: '/belief',
          name: 'Our Lutheran Beliefs',
        },
        {
          classname: '',
          type: 'link',
          iconClass: 'fas fa-landmark',
          link: '/history',
          name: 'History',
        },
      ],
    };
    const handleClose = vi.fn();
    renderWithProviders(<SideMenuItem menu={groupMenu} index={0} handleClose={handleClose} />);

    const button = screen.getByRole('button', { name: 'About Us' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', 'menu-group-about-us');

    const controlledList = document.getElementById('menu-group-about-us');
    expect(controlledList).toBeInTheDocument();
    expect(controlledList).toHaveAttribute('hidden');

    // Click to expand
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(controlledList).not.toHaveAttribute('hidden');
    expect(screen.getByText('Our Lutheran Beliefs')).toBeInTheDocument();
    expect(screen.getByText('History')).toBeInTheDocument();
    expect(screen.getByText('Our Lutheran Beliefs').closest('.menu-item')).toHaveClass('menu-sub-item');

    // Click to collapse
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(controlledList).toHaveAttribute('hidden');
  });
  it('automatically opens a group when it holds the current page', () => {
    mockLocation.pathname = '/staff';
    const groupMenu = {
      classname: 'people-ministries',
      type: 'group',
      iconClass: 'fas fa-users',
      link: '',
      name: 'People & Ministries',
      children: [
        {
          classname: '',
          type: 'link',
          iconClass: 'fas fa-users',
          link: '/staff',
          name: 'Church Staff',
        },
        {
          classname: '',
          type: 'link',
          iconClass: 'fas fa-music',
          link: '/music',
          name: 'Music',
        },
      ],
    };
    const handleClose = vi.fn();
    renderWithProviders(<SideMenuItem menu={groupMenu} index={0} handleClose={handleClose} />);

    const button = screen.getByRole('button', { name: 'People & Ministries' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const controlledList = document.getElementById('menu-group-people-ministries');
    expect(controlledList).not.toHaveAttribute('hidden');
  });
  it('stops click propagation when clicking a group toggle button', () => {
    const groupMenu = {
      classname: 'about-us',
      type: 'group',
      iconClass: 'fas fa-church',
      link: '',
      name: 'About Us',
      children: [
        {
          classname: '', type: 'link', iconClass: '', link: '/belief', name: 'Our Lutheran Beliefs',
        },
      ],
    };
    const parentClick = vi.fn();
    const handleClose = vi.fn();
    renderWithProviders(
      <div onClick={parentClick} role="presentation">
        <SideMenuItem menu={groupMenu} index={0} handleClose={handleClose} />
      </div>,
    );

    const button = screen.getByRole('button', { name: 'About Us' });
    fireEvent.click(button);
    expect(parentClick).not.toHaveBeenCalled();
    expect(handleClose).not.toHaveBeenCalled();
  });
  it('calls handleClose when a sub-item page link is clicked', () => {
    const groupMenu = {
      classname: 'about-us',
      type: 'group',
      iconClass: 'fas fa-church',
      link: '',
      name: 'About Us',
      children: [
        {
          classname: '', type: 'link', iconClass: 'fas fa-landmark', link: '/history', name: 'History',
        },
      ],
    };
    const handleClose = vi.fn();
    renderWithProviders(<SideMenuItem menu={groupMenu} index={0} handleClose={handleClose} />);

    const button = screen.getByRole('button', { name: 'About Us' });
    fireEvent.click(button);

    const link = screen.getByRole('link', { name: /History/i });
    fireEvent.click(link);
    expect(handleClose).toHaveBeenCalled();
  });
  it('hides the event menu item when event is off or empty', () => {
    const eventMenuItem = {
      classname: '', type: 'link', iconClass: 'fas fa-star', link: '/event', name: 'Event',
    };
    const { container } = renderWithProviders(<SideMenuItem menu={eventMenuItem} index={0} handleClose={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('shows the event menu item with its configured title when event is enabled', () => {
    const customContext = {
      ...mockContentContext,
      content: {
        ...mockContentContext.content!,
        eventPage: {
          title: 'Blood Drive',
          comments: '',
          type: 'eventPageContent',
          _id: 'e1',
          enabled: true,
        },
      },
    };
    const eventMenuItem = {
      classname: '', type: 'link', iconClass: 'fas fa-star', link: '/event', name: 'Event',
    };
    render(
      <GoogleOAuthProvider clientId="">
        <ContentContext.Provider value={customContext as React.ContextType<typeof ContentContext>}>
          <SideMenuItem menu={eventMenuItem} index={0} handleClose={vi.fn()} />
        </ContentContext.Provider>
      </GoogleOAuthProvider>,
    );
    const link = screen.getByRole('link', { name: /Blood Drive/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/event');
  });
  it('hides the event menu item while event is loading', () => {
    const customContext = {
      ...mockContentContext,
      eventLoading: true,
      content: {
        ...mockContentContext.content!,
        eventPage: {
          title: 'Blood Drive',
          comments: '',
          type: 'eventPageContent',
          _id: 'e1',
          enabled: true,
        },
      },
    };
    const eventMenuItem = {
      classname: '', type: 'link', iconClass: 'fas fa-star', link: '/event', name: 'Event',
    };
    const { container } = render(
      <GoogleOAuthProvider clientId="">
        <ContentContext.Provider value={customContext as React.ContextType<typeof ContentContext>}>
          <SideMenuItem menu={eventMenuItem} index={0} handleClose={vi.fn()} />
        </ContentContext.Provider>
      </GoogleOAuthProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });
  describe('Giving group (CollegeLutheran#871)', () => {
    const givingGroup = menuItems.find((m) => m.name === 'Giving')!;
    const withStewardship = (enabled: boolean) => ({
      ...mockContentContext,
      content: {
        ...mockContentContext.content!,
        stewardshipPage: {
          title: '', _id: 's1', type: 'stewardshipPageContent', enabled,
        },
      },
    }) as React.ContextType<typeof ContentContext>;
    const renderGiving = (context: React.ContextType<typeof ContentContext>) => render(
      <GoogleOAuthProvider clientId="">
        <ContentContext.Provider value={context}>
          <SideMenuItem menu={givingGroup} index={3} handleClose={vi.fn()} />
        </ContentContext.Provider>
      </GoogleOAuthProvider>,
    );
    const givingLinks = () => within(document.getElementById('menu-group-giving')!)
      .getAllByRole('link')
      .map((link) => [link.textContent?.trim(), link.getAttribute('href')]);

    it('puts the five groups in order, followed by Home', () => {
      const names = menuItems.map((m) => m.name);
      expect(menuItems.filter((m) => m.type === 'group').map((m) => m.name))
        .toEqual(['About Us', 'Worship', 'People & Ministries', 'Giving', 'News & Events']);
      expect(names.indexOf('Home')).toBe(names.indexOf('News & Events') + 1);
    });

    it('lists Offering, Planned Giving, Stewardship, then Volunteering under Giving with their icons', () => {
      expect(givingGroup.iconClass).toBe('fas fa-hand-holding-heart');
      expect(givingGroup.children?.map((c) => [c.name, c.link, c.iconClass])).toEqual([
        ['Offering', '/offering', 'fas fa-handshake'],
        ['Planned Giving', '/planned-giving', 'fas fa-seedling'],
        ['Stewardship', '/stewardship', 'fas fa-step-forward'],
        ['Volunteering', '/volunteering', 'fas fa-hands-helping'],
      ]);
    });

    it('lists each page once and no longer links the old giving addresses', () => {
      const links = menuItems.flatMap((m) => [m, ...(m.children ?? [])])
        .map((m) => m.link).filter(Boolean);
      expect(new Set(links).size).toBe(links.length);
      expect(links).not.toContain('/giving');
      expect(links).not.toContain('/onlinegiving');
    });

    it('shows Offering, Planned Giving and Volunteering, without Stewardship, when Stewardship is off', () => {
      mockLocation.pathname = '/offering';
      renderGiving(withStewardship(false));
      expect(screen.getByRole('button', { name: 'Giving' })).toHaveAttribute('aria-expanded', 'true');
      expect(givingLinks()).toEqual([
        ['Offering', '/offering'], ['Planned Giving', '/planned-giving'], ['Volunteering', '/volunteering'],
      ]);
    });

    it('shows Offering, Planned Giving, Stewardship, then Volunteering last when Stewardship is on', () => {
      mockLocation.pathname = '/stewardship';
      renderGiving(withStewardship(true));
      expect(screen.getByRole('button', { name: 'Giving' })).toHaveAttribute('aria-expanded', 'true');
      expect(givingLinks()).toEqual([
        ['Offering', '/offering'], ['Planned Giving', '/planned-giving'],
        ['Stewardship', '/stewardship'], ['Volunteering', '/volunteering'],
      ]);
    });

    it('opens the Giving group on the Planned Giving page', () => {
      mockLocation.pathname = '/planned-giving';
      renderGiving(withStewardship(false));
      expect(screen.getByRole('button', { name: 'Giving' })).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('link', { name: 'Planned Giving' })).toHaveAttribute('href', '/planned-giving');
    });

    it('opens the Giving group on the Volunteering page', () => {
      mockLocation.pathname = '/volunteering';
      renderGiving(withStewardship(false));
      expect(screen.getByRole('button', { name: 'Giving' })).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('link', { name: 'Volunteering' })).toHaveAttribute('href', '/volunteering');
    });

    it('keeps the Giving group, Offering, Planned Giving and Volunteering available while page content loads', () => {
      mockLocation.pathname = '/';
      renderGiving({ ...mockContentContext, content: {} } as React.ContextType<typeof ContentContext>);
      const button = screen.getByRole('button', { name: 'Giving' });
      expect(button).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(button);
      expect(givingLinks()).toEqual([
        ['Offering', '/offering'], ['Planned Giving', '/planned-giving'], ['Volunteering', '/volunteering'],
      ]);
    });
  });
});

