import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Giving } from '../../src/containers/Giving/index';

describe('Giving', () => {
  it('Renders the Giving component', () => {
    const giving = render(<Giving />).container;
    expect(giving).toMatchSnapshot();
  });

  it('reads Offering in the heading and browser tab and titles the form Online offering', () => {
    render(<Giving />);
    expect(screen.getByRole('heading', { name: 'Offering' })).toBeInTheDocument();
    expect(document.title).toBe('Offering | College Lutheran Church');
    const form = screen.getByTitle('Online offering');
    expect(form).toHaveAttribute('src', 'https://collegelutheranchurch.breezechms.com/give/online');
  });
});
