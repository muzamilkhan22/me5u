import React, { useEffect, useState } from 'react';
import api from '../api';

export default function VideoList(){
  const [videos, setVideos] = useState([]);
  useEffect(()=>{ api.get('/videos').then(r=>setVideos(r.data)); }, []);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
      {videos.map(v => <VideoCard key={v._id} video={v} />)}
    </div>
  );
}

function VideoCard({ video }){
  const handleDownload = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return alert('Log in to download');
      const r = await api.get(`/videos/${video._id}/download`);
      // open presigned link in new tab to trigger browser download
      window.open(r.data.url, '_blank');
    } catch(e) {
      alert(e.response?.data?.error || 'Download failed');
    }
  };

  return (
    <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8 }}>
      <img src={video.thumbnailUrl || 'https://via.placeholder.com/200x120?text=thumb'} alt="" style={{ width: '100%', height: 120, objectFit: 'cover' }} />
      <h3 style={{ margin: '8px 0' }}>{video.title}</h3>
      <p style={{ fontSize: 13 }}>{video.licenseType}</p>
      <button onClick={handleDownload} disabled={!video.downloadAllowed}>
        {video.downloadAllowed ? 'Download' : 'Download (not available)'}
      </button>
    </div>
  );
}

