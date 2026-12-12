import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export default function ImageLightbox({
  images,
  initialIndex = 0,
  onIndexChange,
  onClose,
  title,
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  const activeIndex = currentIndex % images.length

  const selectImage = useCallback((index) => {
    const nextIndex = (index + images.length) % images.length
    setCurrentIndex(nextIndex)
    onIndexChange?.(nextIndex)
  }, [images.length, onIndexChange])

  const showPreviousImage = useCallback(() => {
    selectImage(activeIndex - 1)
  }, [activeIndex, selectImage])

  const showNextImage = useCallback(() => {
    selectImage(activeIndex + 1)
  }, [activeIndex, selectImage])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
      if (images.length > 1 && event.key === 'ArrowLeft') showPreviousImage()
      if (images.length > 1 && event.key === 'ArrowRight') showNextImage()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    activeIndex,
    images.length,
    onClose,
    onIndexChange,
    showNextImage,
    showPreviousImage,
  ])

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-950/95 p-4 text-white sm:p-8"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`${title} image viewer`}
        className="relative flex h-full w-full flex-col items-center justify-center"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="absolute left-0 top-0 text-sm font-medium text-white/80">
          {title}
          {images.length > 1 && ` · ${activeIndex + 1} of ${images.length}`}
        </p>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close image viewer"
          className="absolute right-0 top-0 z-20 cursor-pointer rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus:outline-none focus:ring-4 focus:ring-white/60"
        >
          Close
        </button>
        <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
          {images.length > 1 && (
            <button
              type="button"
              onClick={showPreviousImage}
              aria-label="Previous image"
              className="absolute left-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus:ring-4 focus:ring-white/60 sm:left-2"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          )}
          <img
            src={images[activeIndex]}
            alt={`${title}, image ${activeIndex + 1} of ${images.length}`}
            className="max-h-[calc(100vh-8rem)] max-w-[calc(100vw-4rem)] object-contain"
          />
          {images.length > 1 && (
            <button
              type="button"
              onClick={showNextImage}
              aria-label="Next image"
              className="absolute right-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus:ring-4 focus:ring-white/60 sm:right-2"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex items-center justify-center gap-2 pt-3">
            {images.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => selectImage(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-current={activeIndex === index ? 'true' : undefined}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  activeIndex === index
                    ? 'bg-white'
                    : 'bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        )}
      </section>
    </div>,
    document.body,
  )
}
