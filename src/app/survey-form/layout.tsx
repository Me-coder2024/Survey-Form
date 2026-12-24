import LocalOrigin from './origin';
import './survey.css';
export const metadata = {
  title: 'Gaming Culture & Esports Interest Survey 2027',
  description:
    'Independent research into gaming preferences and community participation.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main className="gs">
      <LocalOrigin />
      <div className="wrap">{children}</div>
    </main>
  );
}
