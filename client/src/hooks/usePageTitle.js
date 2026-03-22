import { useEffect } from 'react';

function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | SEPMS` : 'SEPMS';
  }, [title]);
}

export default usePageTitle;
