import Navbar from './Navbar';
import Sidebar from './Sidebar';

function PageLayout({ children }) {
  return (
    <div className="theme-shell">
      <Sidebar />
      <div className="px-4 py-4 sm:px-6 lg:px-8 lg:py-8">
        <Navbar />
        <main className="pt-7">{children}</main>
      </div>
    </div>
  );
}

export default PageLayout;
