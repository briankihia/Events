import { useMemo } from 'react';

/**
 * Hook to determine the current application mode based on the subdomain.
 * Falls back to local dev ports if no subdomain is detected.
 */
export const useSubdomain = () => {
  const subdomain = useMemo(() => {
    const host = window.location.hostname;
    const parts = host.split('.');
    
    // Check if it's a subdomain (e.g., portal.KIAMA-secure.com)
    // Assuming the main domain is KIAMA-secure.com
    if (parts.length >= 3) {
      return parts[0].toLowerCase();
    }

    // Local development handling based on port
    const port = window.location.port;
    if (port === '5173') return 'www';
    if (port === '5174') return 'scan'; // Assuming scanner runs on 5174 locally
    
    return 'www'; // Default
  }, []);

  const isMarketplace = subdomain === 'www';
  const isPortal = subdomain === 'portal';
  const isAdmin = subdomain === 'admin';
  const isScanner = subdomain === 'scan';

  return {
    subdomain,
    isMarketplace,
    isPortal,
    isAdmin,
    isScanner,
    // Helper to get app name
    appName: {
      www: 'KIAMA Marketplace',
      portal: 'KIAMA Portal',
      admin: 'KIAMA Ops',
      scan: 'KIAMA Scan'
    }[subdomain] || 'KIAMA'
  };
};
