import { useEffect, useMemo, useRef, useState } from "react";
import { saveContinueWatching } from "../lib/storage";

function getDirectVideoUrl(url = "") {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(url) || /video/i.test(url);
}

export default function MoviePlayer({ movie, videoUrl }) {
  const videoRef = useRef(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [resumeAvailable, setResumeAvailable] = useState(false);
  const [resumeTime, setResumeTime] = useState(0);
  const [isPipSupported, setIsPipSupported] = useState(false);

  const isDirectVideo = useMemo(() => getDirectVideoUrl(videoUrl), [videoUrl]);

  useEffect(() => {
    const supportsPiP = typeof document !== "undefined" && "pictureInPictureEnabled" in document;
    setIsPipSupported(Boolean(supportsPiP));
  }, []);

  useEffect(() => {
    if (!isDirectVideo || !movie?.id) {
      return undefined;
    }

    const saved = Number(window.localStorage.getItem(`multimovies-progress-${movie.id}`) || 0);
    if (saved > 5) {
      setResumeAvailable(true);
      setResumeTime(saved);
    }

    const videoElement = videoRef.current;
    if (!videoElement) {
      return undefined;
    }

    const handleTimeUpdate = () => {
      const progress = Number(videoElement.currentTime || 0);
      const duration = Number(videoElement.duration || 0);
      if (progress > 0) {
        window.localStorage.setItem(`multimovies-progress-${movie.id}`, String(progress));
        saveContinueWatching(movie.id, progress, duration, movie.title || "Movie");
      }
    };

    const handleEnded = () => {
      window.localStorage.removeItem(`multimovies-progress-${movie.id}`);
    };

    videoElement.addEventListener("timeupdate", handleTimeUpdate);
    videoElement.addEventListener("ended", handleEnded);

    return () => {
      videoElement.removeEventListener("timeupdate", handleTimeUpdate);
      videoElement.removeEventListener("ended", handleEnded);
    };
  }, [isDirectVideo, movie]);

  useEffect(() => {
    if (!isDirectVideo || !videoRef.current) {
      return;
    }

    const currentTime = Number(window.localStorage.getItem(`multimovies-progress-${movie.id}`) || 0);
    if (currentTime > 5) {
      videoRef.current.currentTime = currentTime;
    }
  }, [isDirectVideo, movie, videoUrl]);

  const handlePlayRateChange = (event) => {
    const nextRate = Number(event.target.value || 1);
    setPlaybackRate(nextRate);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
    }
  };

  const handleResume = () => {
    if (!videoRef.current) {
      return;
    }

    videoRef.current.currentTime = resumeTime;
    videoRef.current.play().catch(() => {
      // Ignore autoplay restrictions.
    });
  };

  const handleEnterPiP = async () => {
    if (!videoRef.current || !("pictureInPictureEnabled" in document)) {
      return;
    }

    try {
      if (document.pictureInPictureElement !== videoRef.current) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (error) {
      // Ignore unsupported PIP errors.
    }
  };

  const handleFullscreen = async () => {
    if (!videoRef.current) {
      return;
    }

    try {
      if (videoRef.current.requestFullscreen) {
        await videoRef.current.requestFullscreen();
      }
    } catch (error) {
      // Ignore fullscreen availability issues.
    }
  };

  if (!videoUrl) {
    return <div className="status-banner">Video not available.</div>;
  }

  if (/youtube\.com|youtu\.be|youtube-nocookie\.com/.test(videoUrl)) {
    return (
      <div className="player-shell">
        <iframe
          className="video-frame"
          src={videoUrl}
          title={movie?.title || "Movie trailer"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (/vimeo\.com/.test(videoUrl)) {
    return (
      <div className="player-shell">
        <iframe
          className="video-frame"
          src={videoUrl}
          title={movie?.title || "Movie trailer"}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="player-shell">
      <div className="player-toolbar">
        <label>
          Speed
          <select value={playbackRate} onChange={handlePlayRateChange}>
            <option value="0.75">0.75x</option>
            <option value="1">1x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2x</option>
          </select>
        </label>

        <button className="secondary-button slim" type="button" onClick={handleFullscreen}>Fullscreen</button>
        {isPipSupported ? (
          <button className="secondary-button slim" type="button" onClick={handleEnterPiP}>Picture in Picture</button>
        ) : null}
      </div>

      {resumeAvailable ? (
        <div className="status-banner">Resume from {Math.floor(resumeTime / 60)}m {Math.floor(resumeTime % 60)}s.</div>
      ) : null}

      <video
        ref={videoRef}
        className="video-frame"
        controls
        preload="metadata"
        playsInline
        onRateChange={(event) => setPlaybackRate(Number(event.target.playbackRate || 1))}
      >
        <source src={videoUrl} />
      </video>

      {resumeAvailable ? (
        <div className="hero-actions">
          <button className="primary-button slim" type="button" onClick={handleResume}>Resume Playback</button>
        </div>
      ) : null}
    </div>
  );
}
