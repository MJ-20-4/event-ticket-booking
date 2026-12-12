import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import ImageLightbox from '../components/ImageLightbox'

const initialFilters = {
  name: '',
  category: '',
  min_price: '',
  max_price: '',
  date_from: '',
  date_to: '',
}

function getErrorMessage(error, fallback) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ') || fallback
  }
  return error.response?.data?.message || fallback
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatPrice(value) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
  }).format(value)
}

function EventImageSlideshow({ eventItem }) {
  const imageUrls = Array.isArray(eventItem.image_urls)
    ? eventItem.image_urls
        .filter((imageUrl) => typeof imageUrl === 'string' && imageUrl.trim())
        .slice(0, 5)
    : []
  const slides = imageUrls.length
    ? imageUrls
    : eventItem.image_url
      ? [eventItem.image_url]
      : []
  const [currentIndex, setCurrentIndex] = useState(0)
  const activeIndex = slides.length ? currentIndex % slides.length : 0
  const activeImage = slides[activeIndex]
  const [failedImage, setFailedImage] = useState('')
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const closeLightbox = useCallback(() => setIsLightboxOpen(false), [])

  return (
    <div className="relative h-48 w-full bg-gradient-to-br from-surface via-surface to-raised">
      {activeImage && failedImage !== activeImage ? (
        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-label={`View ${eventItem.name} image full screen`}
          className="absolute inset-0 h-full w-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-focus"
        >
          <img
            src={activeImage}
            alt={
              slides.length > 1
                ? `${eventItem.name}, image ${activeIndex + 1} of ${slides.length}`
                : eventItem.name
            }
            loading="lazy"
            onError={() => setFailedImage(activeImage)}
            className="h-full w-full object-cover"
          />
        </button>
      ) : (
        <div
          className="flex h-full w-full items-center justify-center text-ink-muted"
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-12 w-12"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="8.5" cy="9" r="1.5" />
            <path d="m21 15-5-5L5 20" />
          </svg>
        </div>
      )}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() =>
              setCurrentIndex((index) => (index - 1 + slides.length) % slides.length)
            }
            aria-label={`Previous image for ${eventItem.name}`}
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/55 text-white shadow transition hover:bg-slate-950/75 focus:outline-none focus:ring-4 focus:ring-white/70"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setCurrentIndex((index) => (index + 1) % slides.length)}
            aria-label={`Next image for ${eventItem.name}`}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/55 text-white shadow transition hover:bg-slate-950/75 focus:outline-none focus:ring-4 focus:ring-white/70"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-slate-950/45 px-2.5 py-1.5">
            {slides.map((imageUrl, index) => (
              <button
                key={`${imageUrl}-${index}`}
                type="button"
                onClick={() => setCurrentIndex(index)}
                aria-label={`Show image ${index + 1} of ${slides.length} for ${eventItem.name}`}
                aria-current={activeIndex === index ? 'true' : undefined}
                className={`h-2 w-2 rounded-full transition ${
                  activeIndex === index ? 'bg-white' : 'bg-white/55 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
      {isLightboxOpen && activeImage && failedImage !== activeImage && (
        <ImageLightbox
          images={slides}
          initialIndex={activeIndex}
          onIndexChange={setCurrentIndex}
          onClose={closeLightbox}
          title={eventItem.name}
        />
      )}
    </div>
  )
}

export default function Events({ isAuthenticated }) {
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState(initialFilters)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentTime, setCurrentTime] = useState(() => Date.now())
  const [bookingEvent, setBookingEvent] = useState(null)
  const [ticketCount, setTicketCount] = useState(1)
  const [isBooking, setIsBooking] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    api.get('/events')
      .then(({ data }) => {
        if (isMounted) setEvents(data)
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(getErrorMessage(requestError, 'Unable to load events. Please try again.'))
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    const nextStart = events.reduce((nearestStart, eventItem) => {
      const startsAt = new Date(eventItem.starts_at).getTime()
      return startsAt > currentTime && startsAt < nearestStart
        ? startsAt
        : nearestStart
    }, Number.POSITIVE_INFINITY)

    if (!Number.isFinite(nextStart)) return undefined

    const timeout = window.setTimeout(
      () => setCurrentTime(Date.now()),
      Math.min(nextStart - Date.now(), 2_147_483_647),
    )

    return () => window.clearTimeout(timeout)
  }, [currentTime, events])

  function updateFilter(event) {
    const { name, value } = event.target
    setFilters((currentFilters) => ({ ...currentFilters, [name]: value }))
  }

  async function handleSearch(event) {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== ''),
    )

    try {
      const { data } = await api.get('/events/search', { params })
      setEvents(data)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to search events. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }

  async function handleReset() {
    setFilters(initialFilters)
    setError('')
    setIsLoading(true)

    try {
      const { data } = await api.get('/events')
      setEvents(data)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to load events. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }

  function openBooking(eventItem) {
    setBookingEvent(eventItem)
    setTicketCount(1)
    setBookingError('')
    setSuccessMessage('')
  }

  async function handleBookingSubmit(event) {
    event.preventDefault()
    if (!bookingEvent) return

    const tickets = Number(ticketCount)
    if (
      !Number.isInteger(tickets) ||
      tickets < 1 ||
      tickets > bookingEvent.seats_available
    ) {
      setBookingError(
        `Enter a number of tickets between 1 and ${bookingEvent.seats_available}.`,
      )
      return
    }

    setBookingError('')
    setIsBooking(true)
    try {
      await api.post(`/events/${bookingEvent.id}/book`, { tickets })
      setEvents((currentEvents) =>
        currentEvents.map((currentEvent) =>
          currentEvent.id === bookingEvent.id
            ? {
                ...currentEvent,
                seats_available: currentEvent.seats_available - tickets,
              }
            : currentEvent,
        ),
      )
      setSuccessMessage(
        `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} booked for ${bookingEvent.name}.`,
      )
      setBookingEvent(null)
      setTicketCount(1)

      try {
        const { data } = await api.get('/events')
        setEvents(data)
        setError('')
      } catch (refreshError) {
        setError(
          `Booking confirmed, but the event list could not be refreshed. ${getErrorMessage(
            refreshError,
            'Please refresh the page.',
          )}`,
        )
      }
    } catch (requestError) {
      setBookingError(
        getErrorMessage(requestError, 'Unable to book this event. Please try again.'),
      )
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <div className="bg-surface">
      <section className="relative overflow-hidden border-b border-hero-border bg-gradient-to-br from-hero-start via-hero-middle to-hero-end text-hero">
         <div className="hidden dark:block absolute top-10 left-10 w-72 h-72 bg-accent-primary rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-glow pointer-events-none"></div>
         <div className="hidden dark:block absolute top-40 right-20 w-96 h-96 bg-accent-secondary rounded-full mix-blend-screen filter blur-[120px] opacity-20 animate-glow pointer-events-none" style={{ animationDelay: '2s' }}></div>
        <div className="hidden dark:block absolute bottom-10 left-1/3 w-80 h-80 bg-accent-primary rounded-full mix-blend-screen filter blur-[100px] opacity-20 animate-glow pointer-events-none" style={{ animationDelay: '4s' }}></div>
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:py-24">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-hero-border bg-hero-soft px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-hero-muted">
              <span className="h-2 w-2 rounded-full bg-hero-accent" />
              Your next great night starts here
            </p>
            <h1 className="mt-7 max-w-2xl text-4xl font-semibold tracking-tight text-hero sm:text-5xl lg:text-6xl">
              Find your next{' '}
              <span className="text-hero-accent">favorite</span> live experience.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-hero-muted sm:text-lg">
              Discover events worth showing up for. Explore the lineup, compare
              dates and prices, and book when you’re ready.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#events"
                className="inline-flex items-center gap-2 rounded-full bg-hero-action px-5 py-3 text-sm font-semibold text-hero-action-text shadow-sm transition hover:bg-hero-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25"
              >
                Explore events
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </a>
              {isAuthenticated ? (
                <Link
                  to="/bookings"
                  className="inline-flex items-center rounded-full border border-hero-border px-5 py-3 text-sm font-semibold text-hero transition hover:bg-hero-soft focus:outline-none focus:ring-4 focus:ring-focus/25"
                >
                  View my bookings
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-full border border-hero-border px-5 py-3 text-sm font-semibold text-hero transition hover:bg-hero-soft focus:outline-none focus:ring-4 focus:ring-focus/25"
                >
                  Create a free account
                </Link>
              )}
            </div>
            <p className="mt-4 text-sm text-hero-muted">
              Free to browse. An account is only needed when you book.
            </p>
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-hero-border pt-6">
              <div>
                <p className="text-sm font-semibold text-hero">Discover</p>
                <p className="mt-1 text-xs leading-5 text-hero-muted">
                  Find a new favorite
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-hero">Choose</p>
                <p className="mt-1 text-xs leading-5 text-hero-muted">
                  Compare dates and prices
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-hero">Go</p>
                <p className="mt-1 text-xs leading-5 text-hero-muted">
                  Keep tickets together
                </p>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div
              className="absolute -inset-4 rotate-3 rounded-[2rem] bg-hero-accent/10 blur-sm"
              aria-hidden="true"
            />
            
            <div className="relative aspect-[4/4.5] overflow-hidden rounded-[1.75rem] border border-hero-border bg-raised shadow-lg shadow-black/10 animate-float">
              <img
                src="https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1400&q=85"
                alt="Audience enjoying a live music event"
                className="h-full w-full object-cover"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/90 via-indigo-950/10 to-indigo-950/10" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-hero-accent">
                  Make it a night
                </p>
                <p className="mt-2 max-w-xs text-2xl font-semibold leading-tight text-white sm:text-3xl">
                  Real moments. Live energy.
                </p>
              </div>
            </div>
            <div className="absolute -left-3 top-8 max-w-[13rem] rounded-2xl border border-subtle bg-surface p-4 text-ink shadow-md sm:-left-8">
              <p className="text-xs font-semibold uppercase tracking-wide text-action-link">
                Start exploring
              </p>
              <p className="mt-1 text-sm font-semibold leading-snug">
                Browse the lineup without creating an account.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-subtle bg-surface">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-highlight-soft text-highlight">
              01
            </span>
            <div>
              <p className="font-semibold text-ink">Find your kind of event</p>
              <p className="mt-1 text-sm text-ink-muted">Search by name, category, date, or price.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-action-soft text-action-link">
              02
            </span>
            <div>
              <p className="font-semibold text-ink">Know before you go</p>
              <p className="mt-1 text-sm text-ink-muted">See event details, venue, and ticket availability.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-highlight-soft text-highlight">
              03
            </span>
            <div>
              <p className="font-semibold text-ink">Book when you’re ready</p>
              <p className="mt-1 text-sm text-ink-muted">Sign in only when it’s time to reserve your tickets.</p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="events"
        className="scroll-mt-24 bg-canvas px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-action-link">
              Browse the lineup
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Events worth leaving home for.
            </h2>
            <p className="mt-3 text-base leading-7 text-ink-muted">
              Explore what’s coming up. No account needed to look around.
            </p>
          </div>

      {successMessage && (
        <div
          className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-status-success-border bg-status-success-bg px-4 py-3 text-sm text-status-success"
          role="status"
          aria-live="polite"
        >
          <p>{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="shrink-0 font-semibold hover:text-status-success"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="mt-8 rounded-2xl border border-subtle bg-surface p-5 shadow-sm sm:p-7"
      >
        <h3 className="text-lg font-semibold text-ink">Refine your search</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-ink-secondary">
            Name
            <input
              type="search"
              name="name"
              maxLength={200}
              value={filters.name}
              onChange={updateFilter}
              placeholder="Search event names"
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
          </label>
          <label className="text-sm font-medium text-ink-secondary">
            Category
            <input
              type="text"
              name="category"
              maxLength={100}
              value={filters.category}
              onChange={updateFilter}
              placeholder="e.g. Music"
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium text-ink-secondary">
              Min price
              <input
                type="number"
                name="min_price"
                min="0"
                max="99999999.99"
                step="0.01"
                value={filters.min_price}
                onChange={updateFilter}
                placeholder="0"
                className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
              />
            </label>
            <label className="text-sm font-medium text-ink-secondary">
              Max price
              <input
                type="number"
                name="max_price"
                min={filters.min_price || '0'}
                max="99999999.99"
                step="0.01"
                value={filters.max_price}
                onChange={updateFilter}
                placeholder="Any"
                className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
              />
            </label>
          </div>
          <label className="text-sm font-medium text-ink-secondary">
            Date from
            <input
              type="date"
              name="date_from"
              value={filters.date_from}
              onChange={updateFilter}
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
          </label>
          <label className="text-sm font-medium text-ink-secondary">
            Date to
            <input
              type="date"
              name="date_to"
              min={filters.date_from || undefined}
              value={filters.date_to}
              onChange={updateFilter}
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3 py-2.5 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
          </label>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-on-action transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
          >
            Search events
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={isLoading}
            className="rounded-lg border border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
          >
            Clear filters
          </button>
        </div>
      </form>

      <div className="mt-12 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold tracking-tight text-ink">
            Upcoming events
          </h3>
          {!isLoading && !error && (
            <p className="mt-1 text-sm text-ink-muted">
              {events.length} {events.length === 1 ? 'event' : 'events'} found
            </p>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-5 rounded-lg border border-status-danger-border bg-status-danger-bg px-4 py-3 text-sm text-status-danger" role="alert">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="mt-6 text-ink-muted" role="status">Loading events…</p>
      ) : !error && events.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-strong bg-surface px-6 py-12 text-center sm:px-10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-action-soft text-action-link">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path d="M4 7.5h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" />
            <path d="M12 7.5v2m0 2v2m0 2v2" />
          </svg>
        </span>
        <h4 className="mt-4 text-lg font-semibold text-ink">
          {Object.values(filters).some(Boolean)
            ? 'No events match those filters.'
            : 'We’re lining up the next great events.'}
        </h4>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-ink-muted">
          {Object.values(filters).some(Boolean)
            ? 'Try adjusting your search, or clear the filters to see the full lineup.'
            : 'There are no upcoming events on sale right now. Check back soon to see what’s next.'}
        </p>
        {!Object.values(filters).some(Boolean) && (
          <a
            href="#about"
            className="mt-5 inline-flex rounded-full border border-strong px-4 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-canvas"
          >
            About Event Booking
          </a>
        )}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => {
            const hasStarted = new Date(eventItem.starts_at).getTime() <= currentTime

            return (
              <article
                key={eventItem.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-subtle bg-surface shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-black/10"
              >
                <EventImageSlideshow eventItem={eventItem} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold leading-snug text-ink">
                      {eventItem.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-action-soft px-2.5 py-1 text-xs font-semibold text-action-link">
                      {eventItem.category}
                    </span>
                  </div>
                  <dl className="mt-5 space-y-3 text-sm">
                    <div>
                      <dt className="font-medium text-ink-muted">Venue</dt>
                      <dd className="mt-0.5 text-ink-secondary">{eventItem.venue}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-ink-muted">Date &amp; time</dt>
                      <dd className="mt-0.5 text-ink-secondary">
                        {formatDateTime(eventItem.starts_at)}
                      </dd>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <dt className="font-medium text-ink-muted">Price</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {formatPrice(eventItem.ticket_price)}
                        </dd>
                      </div>
                      <div className="text-right">
                        <dt className="font-medium text-ink-muted">Seats available</dt>
                        <dd className="mt-0.5 text-ink-secondary">
                          {eventItem.seats_available}
                        </dd>
                      </div>
                    </div>
                  </dl>
                  <div className="mt-auto pt-5">
                    {eventItem.seats_available === 0 || hasStarted ? (
                      <button
                        type="button"
                        disabled
                        className={`w-full cursor-not-allowed rounded-full px-4 py-3 text-sm font-semibold ${
                          eventItem.seats_available === 0
                            ? 'bg-status-soldout-bg text-status-soldout'
                            : 'bg-disabled text-ink-disabled'
                        }`}
                      >
                        {eventItem.seats_available === 0 ? 'Sold out' : 'Event started'}
                      </button>
                    ) : isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => openBooking(eventItem)}
                        disabled={isBooking}
                        className="w-full rounded-full bg-action px-4 py-3 text-sm font-semibold text-on-action transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-muted"
                      >
                        Book tickets
                      </button>
                    ) : (
                      <Link
                        to="/login"
                        className="block w-full rounded-full bg-action px-4 py-3 text-center text-sm font-semibold text-on-action transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25"
                      >
                        Sign in to book
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {bookingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 shadow-2xl sm:p-8"
          >
            <h2
              id="booking-modal-title"
              className="text-xl font-bold tracking-tight text-ink"
            >
              Book {bookingEvent.name}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Choose how many tickets you would like. {bookingEvent.seats_available}{' '}
              {bookingEvent.seats_available === 1 ? 'seat is' : 'seats are'} available.
            </p>

            <form className="mt-6" onSubmit={handleBookingSubmit}>
              <label
                htmlFor="booking-ticket-count"
                className="block text-sm font-medium text-ink-secondary"
              >
                Number of tickets
              </label>
              <input
                id="booking-ticket-count"
                name="tickets"
                type="number"
                min="1"
                max={bookingEvent.seats_available}
                step="1"
                required
                autoFocus
                disabled={isBooking}
                value={ticketCount}
                onChange={(event) => setTicketCount(event.target.value)}
                aria-describedby={bookingError ? 'booking-error' : undefined}
                className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3.5 py-3 text-ink outline-none focus:border-focus focus:ring-4 focus:ring-focus/20"
              />
              {bookingError && (
                <p id="booking-error" className="mt-3 text-sm text-status-danger" role="alert">
                  {bookingError}
                </p>
              )}
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!isBooking) {
                      setBookingEvent(null)
                      setBookingError('')
                    }
                  }}
                  disabled={isBooking}
                  className="rounded-lg border border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBooking}
                  className="rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-on-action transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
                >
                  {isBooking ? 'Booking…' : 'Confirm booking'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
        </div>
      </section>

      <section
        id="about"
        className="scroll-mt-24 bg-surface px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-action-link">
              About Event Booking
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              More time making memories. Less time finding the plan.
            </h2>
            <p className="mt-5 leading-7 text-ink-muted">
              Event Booking brings event details and ticket booking together in
              one simple place. Browse freely, find something that feels right,
              and create an account only when you’re ready to book.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-subtle bg-canvas p-6">
              <span className="text-sm font-bold text-action-link">01 / DISCOVER</span>
              <h3 className="mt-4 text-lg font-semibold text-ink">
                A lineup made easy to explore
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                Search events by name, category, price, or date and see the details at a glance.
              </p>
            </article>
            <article className="rounded-2xl border border-subtle bg-canvas p-6 sm:translate-y-8">
              <span className="text-sm font-bold text-highlight">02 / EXPERIENCE</span>
              <h3 className="mt-4 text-lg font-semibold text-ink">
                Plans that turn into stories
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                From finding an event to keeping track of your tickets, the important details stay together.
              </p>
            </article>
          </div>
        </div>
      </section>

      {!isAuthenticated && (
        <section className="border-y border-subtle bg-canvas px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-action-link">
                Ready when you are
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Your next great event is out there.
              </h2>
              <p className="mt-2 text-sm text-ink-muted">
                Create a free account when you’re ready to reserve tickets.
              </p>
            </div>
            <Link
              to="/register"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-action px-6 py-3 text-sm font-semibold text-on-action transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25"
            >
              Create an account
            </Link>
          </div>
        </section>
      )}

      <footer className="border-t border-subtle bg-surface px-4 py-8 text-ink-secondary sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-ink">Event Booking</p>
            <p className="mt-1 text-sm text-ink-muted">
              Find your next favorite live experience.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm">
            <a href="#events" className="transition hover:text-action-link">
              Events
            </a>
            <a href="#about" className="transition hover:text-action-link">
              About
            </a>
            {!isAuthenticated && (
              <Link to="/login" className="transition hover:text-action-link">
                Sign in
              </Link>
            )}
          </div>
          <p className="text-xs text-ink-muted">
            © {new Date().getFullYear()} Event Booking
          </p>
        </div>
      </footer>
    </div>
  )
}
