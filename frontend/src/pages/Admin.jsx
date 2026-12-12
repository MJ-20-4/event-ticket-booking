import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import ImageLightbox from '../components/ImageLightbox'

const emptyEventForm = {
  code: '',
  name: '',
  venue: '',
  category: '',
  starts_at: '',
  ticket_price: '',
  seats_available: '0',
  image_urls: [''],
}

const inputClass =
  'mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

function getErrorMessage(error, fallback) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ') || fallback
  }
  return error.response?.data?.message || fallback
}

function toLocalDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

function toEventForm(event) {
  const imageUrls = Array.isArray(event.image_urls)
    ? event.image_urls.filter(Boolean)
    : []

  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    starts_at: toLocalDateTime(event.starts_at),
    ticket_price: String(event.ticket_price),
    seats_available: String(event.seats_available),
    image_urls: imageUrls.length
      ? imageUrls
      : event.image_url
        ? [event.image_url]
        : [''],
  }
}

function toEventPayload(form) {
  const imageUrls = form.image_urls
    .map((imageUrl) => imageUrl.trim())
    .filter(Boolean)

  return {
    code: form.code.trim(),
    name: form.name.trim(),
    venue: form.venue.trim(),
    category: form.category.trim(),
    starts_at: new Date(form.starts_at).toISOString(),
    ticket_price: Number(form.ticket_price),
    seats_available: Number(form.seats_available),
    image_url: imageUrls[0] || null,
    image_urls: imageUrls,
  }
}

function EventFields({
  form,
  onChange,
  onImageUrlChange,
  onAddImageUrl,
  onRemoveImageUrl,
  onPreviewImages,
  idPrefix,
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-slate-700">
        Event code
        <input
          id={`${idPrefix}-code`}
          name="code"
          type="text"
          required
          maxLength={64}
          value={form.code}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Event name
        <input
          id={`${idPrefix}-name`}
          name="name"
          type="text"
          required
          maxLength={200}
          value={form.name}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Venue
        <input
          id={`${idPrefix}-venue`}
          name="venue"
          type="text"
          required
          maxLength={200}
          value={form.venue}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Category
        <input
          id={`${idPrefix}-category`}
          name="category"
          type="text"
          required
          maxLength={100}
          value={form.category}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Date and time
        <input
          id={`${idPrefix}-starts-at`}
          name="starts_at"
          type="datetime-local"
          required
          value={form.starts_at}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Ticket price
        <input
          id={`${idPrefix}-ticket-price`}
          name="ticket_price"
          type="number"
          min="0.01"
          max="99999999.99"
          step="0.01"
          required
          value={form.ticket_price}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">
        Seats available
        <input
          id={`${idPrefix}-seats-available`}
          name="seats_available"
          type="number"
          min="0"
          max="2147483647"
          step="1"
          required
          value={form.seats_available}
          onChange={onChange}
          className={inputClass}
        />
      </label>
      <div className="space-y-3 sm:col-span-2">
        <div>
          <p className="text-sm font-medium text-slate-700">Event images</p>
          <p className="mt-1 text-xs text-slate-500">
            Add up to 5 image URLs for the event slideshow.
          </p>
        </div>
        {form.image_urls.map((imageUrl, index) => (
          <div
            key={`${idPrefix}-image-url-${index}`}
            className="flex items-end gap-2"
          >
            <label
              htmlFor={`${idPrefix}-image-url-${index + 1}`}
              className="block flex-1 text-sm font-medium text-slate-700"
            >
              Image URL {index + 1}
              <input
                id={`${idPrefix}-image-url-${index + 1}`}
                type="url"
                value={imageUrl}
                onChange={(event) => onImageUrlChange(index, event.target.value)}
                placeholder="https://example.com/event-image.jpg"
                className={inputClass}
              />
            </label>
            {form.image_urls.length > 1 && (
              <button
                type="button"
                onClick={() => onRemoveImageUrl(index)}
                className="mb-0.5 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                aria-label={`Remove image URL ${index + 1}`}
              >
                Remove
              </button>
            )}
            {imageUrl.trim() && (
              <button
                type="button"
                onClick={() => {
                  const imageUrls = form.image_urls
                    .map((url) => url.trim())
                    .filter(Boolean)
                  const activeIndex = form.image_urls
                    .slice(0, index)
                    .filter((url) => url.trim()).length
                  onPreviewImages(imageUrls, activeIndex, form.name || 'Event')
                }}
                aria-label={`View image URL ${index + 1} full screen`}
                className="mb-0.5 flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <img
                  src={imageUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-10 w-14 rounded object-cover"
                />
                <span className="sr-only">Preview image</span>
              </button>
            )}
          </div>
        ))}
        {form.image_urls.length < 5 && (
          <button
            type="button"
            onClick={onAddImageUrl}
            className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            Add another image
          </button>
        )}
      </div>
    </div>
  )
}

export default function Admin() {
  const [events, setEvents] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [createForm, setCreateForm] = useState(emptyEventForm)
  const [updateForm, setUpdateForm] = useState(emptyEventForm)
  const [lightbox, setLightbox] = useState(null)
  const [selectedEventId, setSelectedEventId] = useState('')
  const [seatsToAdd, setSeatsToAdd] = useState('1')
  const closeLightbox = useCallback(() => setLightbox(null), [])

  useEffect(() => {
    let isMounted = true

    api.get('/events')
      .then(({ data }) => {
        if (isMounted) setEvents(data)
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(
            getErrorMessage(requestError, 'Unable to load events. Please try again.'),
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

  const selectedEvent = events.find(
    (event) => String(event.id) === selectedEventId,
  )

  function updateFormState(setForm) {
    return (event) => {
      const { name, value } = event.target
      setForm((currentForm) => ({ ...currentForm, [name]: value }))
    }
  }

  function updateImageUrlState(setForm) {
    return (index, value) => {
      setForm((currentForm) => ({
        ...currentForm,
        image_urls: currentForm.image_urls.map((imageUrl, imageIndex) =>
          imageIndex === index ? value : imageUrl,
        ),
      }))
    }
  }

  function addImageUrlState(setForm) {
    return () => {
      setForm((currentForm) =>
        currentForm.image_urls.length < 5
          ? { ...currentForm, image_urls: [...currentForm.image_urls, ''] }
          : currentForm,
      )
    }
  }

  function removeImageUrlState(setForm) {
    return (index) => {
      setForm((currentForm) => ({
        ...currentForm,
        image_urls: currentForm.image_urls.filter(
          (_, imageIndex) => imageIndex !== index,
        ),
      }))
    }
  }

  function handleSelectEvent(event) {
    const eventId = event.target.value
    setSelectedEventId(eventId)
    const selected = events.find((item) => String(item.id) === eventId)
    setUpdateForm(selected ? toEventForm(selected) : emptyEventForm)
  }

  async function runAction(request, successText, onSuccess) {
    setIsSubmitting(true)
    setError('')
    setSuccessMessage('')

    try {
      const { data: result } = await request()
      onSuccess?.(result)
      setSuccessMessage(successText)

      try {
        const { data } = await api.get('/events')
        setEvents(data)
      } catch (refreshError) {
        setError(
          `The action succeeded, but events could not be refreshed. ${getErrorMessage(
            refreshError,
            'Please refresh the page.',
          )}`,
        )
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'The action could not be completed.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCreate(event) {
    event.preventDefault()
    const payload = toEventPayload(createForm)

    await runAction(
      () => api.post('/events', payload),
      `Created "${payload.name}".`,
      (createdEvent) => {
        setCreateForm(emptyEventForm)
        setSelectedEventId(String(createdEvent.id))
        setUpdateForm(toEventForm(createdEvent))
      },
    )
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!selectedEvent) return

    const payload = toEventPayload(updateForm)
    await runAction(
      () => api.put(`/events/${selectedEvent.id}`, payload),
      `Updated "${payload.name}".`,
      (updatedEvent) => {
        setUpdateForm(toEventForm(updatedEvent))
      },
    )
  }

  async function handleDelete(event) {
    event.preventDefault()
    if (!selectedEvent) return
    if (!window.confirm(`Delete "${selectedEvent.name}"? This cannot be undone.`)) {
      return
    }

    const eventName = selectedEvent.name
    await runAction(
      () => api.delete(`/events/${selectedEvent.id}`),
      `Deleted "${eventName}".`,
      () => {
        setSelectedEventId('')
        setUpdateForm(emptyEventForm)
      },
    )
  }

  async function handleAddSeats(event) {
    event.preventDefault()
    if (!selectedEvent) return

    const seats = Number(seatsToAdd)
    await runAction(
      () => api.post(`/events/${selectedEvent.id}/add-seats`, { seats }),
      `Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to "${selectedEvent.name}".`,
      (updatedEvent) => {
        setUpdateForm(toEventForm(updatedEvent))
        setSeatsToAdd('1')
      },
    )
  }

  return (
    <section>
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
        Event Booking
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
        Admin dashboard
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Create and manage upcoming events, update event details, and add seats.
      </p>

      {successMessage && (
        <p
          className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
          aria-live="polite"
        >
          {successMessage}
        </p>
      )}
      {error && (
        <p
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-xl font-semibold text-slate-950">Add an event</h2>
          <p className="mt-1 text-sm text-slate-600">
            Create a new event for guests to book.
          </p>
          <form className="mt-5 space-y-5" onSubmit={handleCreate}>
            <EventFields
              form={createForm}
              onChange={updateFormState(setCreateForm)}
              onImageUrlChange={updateImageUrlState(setCreateForm)}
              onAddImageUrl={addImageUrlState(setCreateForm)}
              onRemoveImageUrl={removeImageUrlState(setCreateForm)}
              onPreviewImages={(images, index, title) =>
                setLightbox({ images, index, title })
              }
              idPrefix="create-event"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Saving…' : 'Create event'}
            </button>
          </form>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-slate-950">
              Manage an event
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select an upcoming event to update, delete, or add seats.
            </p>
            <label className="mt-5 block text-sm font-medium text-slate-700">
              Event
              <select
                value={selectedEventId}
                onChange={handleSelectEvent}
                disabled={isLoading || events.length === 0 || isSubmitting}
                className={inputClass}
              >
                <option value="">
                  {isLoading ? 'Loading events…' : 'Select an upcoming event'}
                </option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} — {event.starts_at.slice(0, 10)}
                  </option>
                ))}
              </select>
            </label>
            {!isLoading && events.length === 0 && (
              <p className="mt-2 text-sm text-slate-500">
                There are no upcoming events to manage.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-slate-950">Update event</h2>
            <form className="mt-5 space-y-5" onSubmit={handleUpdate}>
              <EventFields
                form={updateForm}
                onChange={updateFormState(setUpdateForm)}
                onImageUrlChange={updateImageUrlState(setUpdateForm)}
                onAddImageUrl={addImageUrlState(setUpdateForm)}
                onRemoveImageUrl={removeImageUrlState(setUpdateForm)}
                onPreviewImages={(images, index, title) =>
                  setLightbox({ images, index, title })
                }
                idPrefix="update-event"
              />
              <button
                type="submit"
                disabled={!selectedEvent || isSubmitting}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Saving…' : 'Save event changes'}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-slate-950">Add seats</h2>
            <form className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end" onSubmit={handleAddSeats}>
              <label className="block flex-1 text-sm font-medium text-slate-700">
                Number of seats
                <input
                  type="number"
                  name="seats"
                  min="1"
                  max="2147483647"
                  step="1"
                  required
                  value={seatsToAdd}
                  onChange={(event) => setSeatsToAdd(event.target.value)}
                  disabled={!selectedEvent || isSubmitting}
                  className={inputClass}
                />
              </label>
              <button
                type="submit"
                disabled={!selectedEvent || isSubmitting}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Add seats
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-slate-950">Delete event</h2>
            <p className="mt-1 text-sm text-slate-600">
              Deleting an event cannot be undone.
            </p>
            <form className="mt-5" onSubmit={handleDelete}>
              <button
                type="submit"
                disabled={!selectedEvent || isSubmitting}
                className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Delete selected event
              </button>
            </form>
          </section>
        </div>
      </div>
      {lightbox && (
        <ImageLightbox
          images={lightbox.images}
          initialIndex={lightbox.index}
          onClose={closeLightbox}
          title={lightbox.title}
        />
      )}
    </section>
  )
}
