import { useCallback, useEffect, useState } from 'react'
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
    <div className="relative h-48 w-full bg-gradient-to-br from-indigo-100 via-violet-100 to-fuchsia-100">
      {activeImage && failedImage !== activeImage ? (
        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-label={`View ${eventItem.name} image full screen`}
          className="absolute inset-0 h-full w-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-indigo-500"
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
          className="flex h-full w-full items-center justify-center text-indigo-400"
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
                  activeIndex === index ? 'bg-white' : 'bg-white/55 hover:bg-white/80'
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

export default function Events() {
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
    <section>
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
        Event Booking
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
        Find your next event
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Browse upcoming events and manage your bookings from one place.
      </p>

      {successMessage && (
        <div
          className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
          aria-live="polite"
        >
          <p>{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="shrink-0 font-semibold hover:text-emerald-950"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 className="text-lg font-semibold text-slate-950">Find an event</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">
            Name
            <input
              type="search"
              name="name"
              maxLength={200}
              value={filters.name}
              onChange={updateFilter}
              placeholder="Search event names"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Category
            <input
              type="text"
              name="category"
              maxLength={100}
              value={filters.category}
              onChange={updateFilter}
              placeholder="e.g. Music"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium text-slate-700">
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
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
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
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </label>
          </div>
          <label className="text-sm font-medium text-slate-700">
            Date from
            <input
              type="date"
              name="date_from"
              value={filters.date_from}
              onChange={updateFilter}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Date to
            <input
              type="date"
              name="date_to"
              min={filters.date_from || undefined}
              value={filters.date_to}
              onChange={updateFilter}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Search events
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={isLoading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Clear filters
          </button>
        </div>
      </form>

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-950">
            Upcoming events
          </h2>
          {!isLoading && !error && (
            <p className="mt-1 text-sm text-slate-600">
              {events.length} {events.length === 1 ? 'event' : 'events'} found
            </p>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="mt-6 text-slate-600" role="status">Loading events…</p>
      ) : !error && events.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-slate-600">
          No upcoming events match your search.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => {
            const hasStarted = new Date(eventItem.starts_at).getTime() <= currentTime

            return (
              <article
                key={eventItem.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <EventImageSlideshow eventItem={eventItem} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold leading-snug text-slate-950">
                      {eventItem.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      {eventItem.category}
                    </span>
                  </div>
                  <dl className="mt-5 space-y-3 text-sm">
                    <div>
                      <dt className="font-medium text-slate-500">Venue</dt>
                      <dd className="mt-0.5 text-slate-800">{eventItem.venue}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-500">Date &amp; time</dt>
                      <dd className="mt-0.5 text-slate-800">
                        {formatDateTime(eventItem.starts_at)}
                      </dd>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <dt className="font-medium text-slate-500">Price</dt>
                        <dd className="mt-0.5 font-semibold text-slate-950">
                          {formatPrice(eventItem.ticket_price)}
                        </dd>
                      </div>
                      <div className="text-right">
                        <dt className="font-medium text-slate-500">Seats available</dt>
                        <dd className="mt-0.5 text-slate-800">
                          {eventItem.seats_available}
                        </dd>
                      </div>
                    </div>
                  </dl>
                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      onClick={() => openBooking(eventItem)}
                      disabled={
                        eventItem.seats_available === 0 ||
                        hasStarted ||
                        isBooking
                      }
                      className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      Book
                    </button>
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
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
          >
            <h2
              id="booking-modal-title"
              className="text-xl font-bold tracking-tight text-slate-950"
            >
              Book {bookingEvent.name}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Choose how many tickets you would like. {bookingEvent.seats_available}{' '}
              {bookingEvent.seats_available === 1 ? 'seat is' : 'seats are'} available.
            </p>

            <form className="mt-6" onSubmit={handleBookingSubmit}>
              <label
                htmlFor="booking-ticket-count"
                className="block text-sm font-medium text-slate-700"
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
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
              {bookingError && (
                <p id="booking-error" className="mt-3 text-sm text-red-700" role="alert">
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
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBooking}
                  className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isBooking ? 'Booking…' : 'Confirm booking'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
