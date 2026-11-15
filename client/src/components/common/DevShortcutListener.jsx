import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export const DEV_PORTAL_ROUTE = process.env.REACT_APP_DEV_CREDIT_ROUTE || '/dev-portal-7x9k2';

const DevShortcutListener = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Check for 'D' key with Ctrl (Windows/Linux) or Meta (Mac) and Shift
      const isDKey = e.key === 'D' || e.key === 'd';
      const isModifierPressed = (e.ctrlKey || e.metaKey) && e.shiftKey;

      if (!isModifierPressed || !isDKey) {
        return;
      }

      // Safeguard: Never interfere with active text fields, textareas, selects, or contenteditables
      const activeElement = document.activeElement;
      if (activeElement) {
        const tagName = activeElement.tagName?.toLowerCase();
        const isEditable =
          activeElement.isContentEditable ||
          tagName === 'input' ||
          tagName === 'textarea' ||
          tagName === 'select';

        if (isEditable) {
          return;
        }
      }

      // Prevent default browser bookmark/download hotkeys if applicable
      e.preventDefault();

      // Navigate to the private Developer Credit Portal
      navigate(DEV_PORTAL_ROUTE);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate]);

  return null;
};

export default DevShortcutListener;

