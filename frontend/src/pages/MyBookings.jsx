import { useEffect, useState } from 'react'
import api from '../api'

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

export default function MyBookings() {
  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentTime, setCurrentTime] = useState(() => Date.now())
  const [cancellingBookingId, setCancellingBookingId] = useState(null)

  useEffect(() => {
    let isMounted = true

    api.get('/bookings/me')
      .then(({ data }) => {
        if (isMounted) setBookings(data)
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(
            getErrorMessage(requestError, 'Unable to load your bookings. Please try again.'),
          )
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
    const nextStart = bookings.reduce((nearestStart, booking) => {
      const startsAt = new Date(booking.event.starts_at).getTime()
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
  }, [bookings, currentTime])

  async function handleCancel(booking) {
    setCancellingBookingId(booking.id)
    setError('')

    try {
      await api.post(`/bookings/${booking.id}/cancel`)
      setBookings((currentBookings) =>
        currentBookings.map((currentBooking) =>
          currentBooking.id === booking.id
            ? { ...currentBooking, status: 'cancelled' }
            : currentBooking,
        ),
      )

      try {
        const { data } = await api.get('/bookings/me')
        setBookings(data)
      } catch (refreshError) {
        setError(
          `Booking cancelled, but the list could not be refreshed. ${getErrorMessage(
            refreshError,
            'Please refresh the page.',
          )}`,
        )
      }
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, 'Unable to cancel this booking. Please try again.'),
      )
    } finally {
      setCancellingBookingId(null)
    }
  }

  return (
    <section>
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
        Your account
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
        My Bookings
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Review your tickets and manage upcoming event bookings.
      </p>

      {error && (
        <p
          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="mt-8 text-slate-600" role="status">
          Loading your bookings…
        </p>
      ) : !error && bookings.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-slate-600">
          You don’t have any bookings yet.
        </p>
      ) : (
        <ul className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const eventHasNotStarted =
              new Date(booking.event.starts_at).getTime() > currentTime
            const canCancel =
              booking.status === 'confirmed' && eventHasNotStarted
            const isCancelling = cancellingBookingId === booking.id
            const statusClass =
              booking.status === 'confirmed'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'

            return (
              <li
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-lg font-semibold text-slate-950">
                        {booking.event.name}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass}`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {formatDateTime(booking.event.starts_at)}
                    </p>
                    <dl className="mt-5 grid grid-cols-2 gap-4 sm:max-w-md">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Tickets
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900">
                          {booking.tickets}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Total price
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900">
                          {formatPrice(booking.total_price)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => handleCancel(booking)}
                      disabled={cancellingBookingId !== null}
                      className="shrink-0 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isCancelling ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
