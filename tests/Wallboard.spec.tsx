import { render } from "@testing-library/react";
import Wallboard from "@/apps/Wallboard/Wallboard";
import '@testing-library/jest-dom';

jest.mock('recharts', () => {
    const OriginalModule = jest.requireActual('recharts');
    return {
        ...OriginalModule,
        ResponsiveContainer: ({ children }: any) => (
            <div style={{ width: '100%', height: '100%' }}>
                {children}
            </div>
        ),
    };
});


jest.mock('@/lib/firebase/config', () => ({
  db: {},
  auth: {},
  app: {},
}));


describe('Wallboard', () => {
    it('renders', () => {
        render(<Wallboard />);
    });
});
