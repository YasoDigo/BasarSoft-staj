import React, { useState, useEffect, useCallback } from 'react';
import { pointService } from '../services/api';

const Sidebar = ({ isOpen, onClose, onViewGeometry, onDeleteClick }) => {
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 6;

  // Database'den veri yükleme
  const loadPoints = useCallback(async (page = 1, search = '') => {
    setLoading(true);

    try {
      const params = {
        page: page,
        limit: ITEMS_PER_PAGE,
        search: search.trim(),
      };

      const response = await pointService.getAll(params);

      if (response.data.success) {
        const data = response.data.data || [];
        setPoints(data);
        setCurrentPage(page);
      } else {
        setPoints([]);
      }
    } catch (error) {
      console.error('Error loading points:', error);
      window.toaster?.error('Veriler yüklenirken hata oluştu!');
      setPoints([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sidebar açıldığında verileri yükle
  useEffect(() => {
    if (isOpen) {
      loadPoints(1, '');
      setSearchTerm('');
      setCurrentPage(1);
    }
  }, [isOpen, loadPoints]);

  // Debounce ile otomatik arama - yazdıkça 500ms sonra arama yap
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      if (searchTerm.trim() === '') {
        loadPoints(1, '');
      } else {
        loadPoints(1, searchTerm.trim());
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, isOpen, loadPoints]);

  const handleDelete = (point) => {
    if (onDeleteClick) {
      onDeleteClick(point);
    }
  };

  const isWKT = (searchText) => {
    const wktPattern = /^(POINT|LINESTRING|POLYGON)\s*\(/i;
    return wktPattern.test(searchText.trim());
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      loadPoints(1, '');
      return;
    }

    const trimmedSearch = searchTerm.trim();

    // WKT araması
    if (isWKT(trimmedSearch)) {
      try {
        const response = await pointService.searchByWKT(trimmedSearch);

        if (response.data.success && response.data.data.length > 0) {
          const foundPoint = response.data.data[0];
          if (onViewGeometry) {
            onViewGeometry(foundPoint);
            window.toaster?.success(
              `WKT değeri "${foundPoint.name}" noktasında bulundu`
            );
          }
        } else {
          // WKT database'de yok, geçici göster
          const tempPoint = { wkt: trimmedSearch };
          if (onViewGeometry) {
            onViewGeometry(tempPoint);
            window.toaster?.info(
              'WKT konumu haritada gösteriliyor - Tıklayarak kayıt edebilirsiniz'
            );
          }
        }
      } catch (error) {
        window.toaster?.error('WKT aramasında hata oluştu!');
      }
    } else {
      // Normal arama
      loadPoints(1, trimmedSearch);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Sayfa değiştirme
  const handlePageChange = (newPage) => {
    const calculatedTotalPages = Math.ceil(points.length / ITEMS_PER_PAGE) || 1;
    if (
      newPage >= 1 &&
      newPage <= calculatedTotalPages &&
      newPage !== currentPage
    ) {
      setCurrentPage(newPage);
    }
  };

  // Mevcut sayfa için verileri slice et
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentPoints = points.slice(startIndex, endIndex);

  const getGeometryType = (wkt) => {
    if (wkt?.startsWith('POINT'))
      return { type: 'Point', icon: '📍', color: '#007bff' };
    if (wkt?.startsWith('LINESTRING'))
      return { type: 'Line', icon: '📏', color: '#28a745' };
    if (wkt?.startsWith('POLYGON'))
      return { type: 'Area', icon: '🔷', color: '#dc3545' };
    return { type: 'Unknown', icon: '❓', color: '#6c757d' };
  };

  // Stil tanımları
  const sidebarStyle = {
    position: 'fixed',
    top: 0,
    right: isOpen ? 0 : '-400px',
    width: '380px',
    height: '100vh',
    backgroundColor: '#fff',
    boxShadow: '-4px 0 20px rgba(0,0,0,0.15)',
    zIndex: 1500,
    transition: 'right 0.3s ease',
    display: 'flex',
    flexDirection: 'column',
  };

  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1400,
    opacity: isOpen ? 1 : 0,
    visibility: isOpen ? 'visible' : 'hidden',
    transition: 'all 0.3s ease',
  };

  const headerStyle = {
    padding: '24px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa',
  };

  const searchContainerStyle = {
    display: 'flex',
    width: '100%',
    alignItems: 'stretch',
    marginBottom: '12px',
  };

  const searchStyle = {
    width: 'calc(100% - 50px)',
    padding: '12px 16px',
    border: '2px solid #e0e0e0',
    borderRadius: '25px 0 0 25px',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.3s ease',
    backgroundColor: '#fff',
  };

  const searchButtonStyle = {
    width: '50px',
    height: '48px',
    backgroundColor: '#007bff',
    color: 'white',
    border: '2px solid #007bff',
    borderLeft: 'none',
    borderRadius: '0 25px 25px 0',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '16px',
    transition: 'background-color 0.3s ease',
  };

  const infoStyle = {
    fontSize: '12px',
    color: '#6c757d',
    textAlign: 'center',
  };

  const contentStyle = {
    flex: 1,
    overflow: 'auto',
    padding: '0',
  };

  const paginationStyle = {
    padding: '16px 24px',
    borderTop: '1px solid #e0e0e0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  };

  // TOOLBAR STILI PAGINATION BUTONLARI
  const toolbarButtonStyle = {
    padding: '8px 16px',
    margin: '0 4px',
    border: '2px solid #007bff',
    backgroundColor: '#fff',
    color: '#007bff',
    borderRadius: '20px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '12px',
    transition: 'all 0.3s ease',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  };

  const disabledToolbarButtonStyle = {
    padding: '8px 16px',
    margin: '0 4px',
    border: '2px solid #dee2e6',
    backgroundColor: '#f8f9fa',
    color: '#6c757d',
    borderRadius: '20px',
    cursor: 'not-allowed',
    fontWeight: '600',
    fontSize: '12px',
    boxShadow: 'none',
  };

  const itemStyle = {
    padding: '16px 24px',
    borderBottom: '1px solid #f0f0f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    transition: 'background-color 0.2s ease',
  };

  const buttonContainerStyle = {
    display: 'flex',
    gap: '8px',
  };

  const viewButtonStyle = {
    padding: '8px 16px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: '600',
    transition: 'background-color 0.3s ease',
  };

  const deleteButtonStyle = {
    padding: '8px 12px',
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: '600',
    transition: 'background-color 0.3s ease',
  };

  const closeButtonStyle = {
    position: 'absolute',
    top: '24px',
    right: '24px',
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#6c757d',
  };

  if (!isOpen) {
    return <div style={overlayStyle} onClick={onClose} />;
  }

  // Toplam sayfa sayısını hesapla
  const calculatedTotalPages = Math.ceil(points.length / ITEMS_PER_PAGE) || 1;

  return (
    <>
      <div style={overlayStyle} onClick={onClose} />
      <div style={sidebarStyle}>
        <div style={headerStyle}>
          <button style={closeButtonStyle} onClick={onClose}>
            ×
          </button>
          <h2 style={{ margin: '0 0 16px 0', fontSize: '20px', color: '#333' }}>
            Kayıtlı Veriler
          </h2>
          <div style={searchContainerStyle}>
            <input
              type="text"
              placeholder="İsim veya WKT değeri girin"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              style={searchStyle}
            />
            <button
              style={searchButtonStyle}
              onClick={handleSearch}
              onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
              onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
              title="Ara"
            >
              🔍
            </button>
          </div>
          <div style={infoStyle}>
            {searchTerm
              ? `"${searchTerm}" için ${points.length} sonuç bulundu`
              : `Toplam ${points.length} kayıt mevcut`}
          </div>
        </div>

        <div style={contentStyle}>
          {loading ? (
            <div
              style={{ padding: '40px', textAlign: 'center', color: '#6c757d' }}
            >
              Yükleniyor...
            </div>
          ) : currentPoints.length === 0 ? (
            <div
              style={{ padding: '40px', textAlign: 'center', color: '#6c757d' }}
            >
              {searchTerm ? 'Arama sonucu bulunamadı' : 'Henüz veri yok'}
            </div>
          ) : (
            currentPoints.map((point) => {
              const geomInfo = getGeometryType(point.wkt);
              return (
                <div
                  key={point.id}
                  style={itemStyle}
                  onMouseEnter={(e) =>
                    (e.target.style.backgroundColor = '#f8f9fa')
                  }
                  onMouseLeave={(e) =>
                    (e.target.style.backgroundColor = 'transparent')
                  }
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        marginBottom: '8px',
                      }}
                    >
                      <span style={{ fontSize: '18px', marginRight: '8px' }}>
                        {geomInfo.icon}
                      </span>
                      <strong style={{ color: '#333', fontSize: '16px' }}>
                        {point.name}
                      </strong>
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#6c757d',
                        display: 'flex',
                        gap: '12px',
                      }}
                    >
                      <span>ID: {point.id}</span>
                      <span style={{ color: geomInfo.color }}>
                        {geomInfo.type}
                      </span>
                    </div>
                  </div>

                  <div style={buttonContainerStyle}>
                    <button
                      style={viewButtonStyle}
                      onClick={() => onViewGeometry(point)}
                      onMouseEnter={(e) =>
                        (e.target.style.backgroundColor = '#0056b3')
                      }
                      onMouseLeave={(e) =>
                        (e.target.style.backgroundColor = '#007bff')
                      }
                    >
                      Göster
                    </button>
                    <button
                      style={deleteButtonStyle}
                      onClick={() => handleDelete(point)}
                      onMouseEnter={(e) =>
                        (e.target.style.backgroundColor = '#c82333')
                      }
                      onMouseLeave={(e) =>
                        (e.target.style.backgroundColor = '#dc3545')
                      }
                      title="Sil"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* TOOLBAR STILI PAGINATION */}
        {calculatedTotalPages > 1 && (
          <div style={paginationStyle}>
            <button
              style={
                currentPage === 1
                  ? disabledToolbarButtonStyle
                  : toolbarButtonStyle
              }
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              onMouseEnter={(e) => {
                if (currentPage !== 1) {
                  e.target.style.backgroundColor = '#007bff';
                  e.target.style.color = '#fff';
                  e.target.style.boxShadow = '0 4px 8px rgba(0,123,255,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (currentPage !== 1) {
                  e.target.style.backgroundColor = '#fff';
                  e.target.style.color = '#007bff';
                  e.target.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                }
              }}
            >
              ◀ Önceki
            </button>

            <span
              style={{ fontSize: '14px', color: '#6c757d', fontWeight: '600' }}
            >
              {currentPage} / {calculatedTotalPages}
            </span>

            <button
              style={
                currentPage === calculatedTotalPages
                  ? disabledToolbarButtonStyle
                  : toolbarButtonStyle
              }
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === calculatedTotalPages}
              onMouseEnter={(e) => {
                if (currentPage !== calculatedTotalPages) {
                  e.target.style.backgroundColor = '#007bff';
                  e.target.style.color = '#fff';
                  e.target.style.boxShadow = '0 4px 8px rgba(0,123,255,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (currentPage !== calculatedTotalPages) {
                  e.target.style.backgroundColor = '#fff';
                  e.target.style.color = '#007bff';
                  e.target.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                }
              }}
            >
              Sonraki ▶
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default Sidebar;
