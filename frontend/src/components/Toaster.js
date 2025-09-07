// components/Toaster.js
import React, { useState, useEffect, useCallback } from 'react';

const Toaster = () => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    // Önce toast'ı removing durumuna getir (animasyon için)
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id ? { ...toast, removing: true } : toast
      )
    );

    // Animasyon tamamlandıktan sonra toast'ı kaldır
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 300);
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3000) => {
      const id = Date.now() + Math.random();
      const toast = { id, message, type, duration, removing: false };

      setToasts((prev) => [...prev, toast]);

      // Auto remove after duration
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }

      return id;
    },
    [removeToast]
  );

  // Global toaster functions
  useEffect(() => {
    window.toaster = {
      success: (message, duration) => addToast(message, 'success', duration),
      error: (message, duration) => addToast(message, 'error', duration),
      info: (message, duration) => addToast(message, 'info', duration),
      warning: (message, duration) => addToast(message, 'warning', duration),
    };

    return () => {
      delete window.toaster;
    };
  }, [addToast]);

  const getToastStyle = (type, removing = false) => {
    const baseStyle = {
      padding: '12px 16px',
      margin: '8px 0',
      borderRadius: '12px',
      color: '#fff',
      fontSize: '14px',
      fontWeight: '500',
      cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      maxWidth: '300px',
      wordBreak: 'break-word',
      lineHeight: '1.4',
      // Animasyon stilleri
      transform: removing
        ? 'translateY(100%) scale(0.8)'
        : 'translateY(0) scale(1)',
      opacity: removing ? 0 : 1,
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      // Slide-in animasyonu için
      animation: removing
        ? 'none'
        : 'slideInUp 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    };

    const typeStyles = {
      success: {
        backgroundColor: 'rgba(34, 197, 94, 0.9)',
        borderColor: 'rgba(34, 197, 94, 0.3)',
      },
      error: {
        backgroundColor: 'rgba(239, 68, 68, 0.9)',
        borderColor: 'rgba(239, 68, 68, 0.3)',
      },
      warning: {
        backgroundColor: 'rgba(245, 158, 11, 0.9)',
        borderColor: 'rgba(245, 158, 11, 0.3)',
      },
      info: {
        backgroundColor: 'rgba(59, 130, 246, 0.9)',
        borderColor: 'rgba(59, 130, 246, 0.3)',
      },
    };

    return { ...baseStyle, ...typeStyles[type] };
  };

  const containerStyle = {
    position: 'fixed',
    bottom: '20px',
    left: '20px',
    zIndex: 9999,
    pointerEvents: 'none',
    display: 'flex',
    flexDirection: 'column-reverse',
    alignItems: 'flex-start',
  };

  const toastItemStyle = {
    pointerEvents: 'auto',
  };

  // CSS keyframes'i head'e ekle
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideInUp {
        from {
          transform: translateY(100%) scale(0.8);
          opacity: 0;
        }
        to {
          transform: translateY(0) scale(1);
          opacity: 1;
        }
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div style={containerStyle}>
      {toasts.map((toast) => (
        <div
          key={toast.id}
          style={{
            ...toastItemStyle,
            ...getToastStyle(toast.type, toast.removing),
          }}
          onClick={() => removeToast(toast.id)}
          onMouseEnter={(e) => {
            if (!toast.removing) {
              e.target.style.transform = 'translateY(0) scale(1.02)';
              e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.2)';
            }
          }}
          onMouseLeave={(e) => {
            if (!toast.removing) {
              e.target.style.transform = 'translateY(0) scale(1)';
              e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            }
          }}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
};

export default Toaster;
