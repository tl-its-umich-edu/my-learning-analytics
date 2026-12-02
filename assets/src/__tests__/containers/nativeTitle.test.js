/* global it, expect, jest, beforeAll */

import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { TextDecoder, TextEncoder } from 'node:util'

jest.mock('../../containers/GradeDistribution', () => () => null)
jest.mock('../../containers/AssignmentPlanningV2', () => () => null)
jest.mock('../../containers/ResourcesAccessed', () => () => null)

globalThis.TextDecoder = TextDecoder
globalThis.TextEncoder = TextEncoder

let MemoryRouter
let createMemoryRouter
let RouterProvider
let App

beforeAll(async () => {
  const globalsElement = document.createElement('script')
  globalsElement.id = 'myla_globals'
  globalsElement.type = 'application/json'
  globalsElement.textContent = JSON.stringify({
    survey_link: { text: '', url: '' },
    view_help_urls: {},
    user_courses_info: []
  })
  document.body.appendChild(globalsElement)
  ;({ MemoryRouter, createMemoryRouter, RouterProvider } = await import('react-router-dom'))
  App = (await import('../../containers/App')).default
})

const user = {
  isLoggedIn: true,
  loginURL: '',
  relatedCourses: [],
  admin: true,
  initials: 'T'
}

it('sets one native document title for the course list, course, and views', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      name: 'Synthetic course',
      course_data_loaded: 1,
      course_view_options: { ra: true, ap: true, gd: true }
    })
  })

  async function renderTitle (pathname) {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[pathname]}>
          <App user={user} />
        </MemoryRouter>
      )
      await new Promise(resolve => setTimeout(resolve, 0))
    })
    const result = {
      title: document.title,
      count: document.head.querySelectorAll('title').length
    }
    await act(async () => root.unmount())
    container.remove()
    return result
  }

  try {
    const cases = [
      ['/courses', 'Courses | My Learning Analytics'],
      ['/courses/1', 'Synthetic course | My Learning Analytics'],
      ['/courses/1/grades', 'Grade Distribution | My Learning Analytics'],
      ['/courses/1/assignments', 'Assignment Planning | My Learning Analytics'],
      ['/courses/1/resources', 'Resources Accessed | My Learning Analytics'],
      ['/courses/001/GRADES/', 'Grade Distribution | My Learning Analytics'],
      ['/courses/1/other/grades', 'Synthetic course | My Learning Analytics']
    ]

    for (const [pathname, expectedTitle] of cases) {
      await expect(renderTitle(pathname)).resolves.toEqual({ title: expectedTitle, count: 1 })
    }
  } finally {
    globalThis.fetch = originalFetch
  }
})

it('shows a view title only when the user can see that view, consistently across all three views', async () => {
  const originalFetch = globalThis.fetch

  async function renderTitle (pathname, renderUser, viewOptions, dataLoaded = 1) {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        name: 'Synthetic course',
        course_data_loaded: dataLoaded,
        course_view_options: viewOptions
      })
    })
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[pathname]}>
          <App user={renderUser} />
        </MemoryRouter>
      )
      await new Promise(resolve => setTimeout(resolve, 0))
    })
    const title = document.title
    await act(async () => root.unmount())
    container.remove()
    return title
  }

  const student = { isLoggedIn: true, loginURL: '', relatedCourses: [], admin: false, initials: 'S' }
  const admin = { isLoggedIn: true, loginURL: '', relatedCourses: [], admin: true, initials: 'T' }
  const courseTitle = 'Synthetic course | My Learning Analytics'
  const allDisabled = { ra: false, ap: false, gd: false }
  const allEnabled = { ra: true, ap: true, gd: true }
  const views = [
    ['resources', 'Resources Accessed'],
    ['assignments', 'Assignment Planning'],
    ['grades', 'Grade Distribution']
  ]

  try {
    // Distinct course ids avoid useFetch's module-level URL cache across renders.
    let id = 100
    for (const [route, label] of views) {
      // Student + disabled view: title falls back to the course name (view hidden).
      await expect(renderTitle(`/courses/${id++}/${route}`, student, allDisabled)).resolves.toBe(courseTitle)
      // Student + enabled view: the view title is shown.
      await expect(renderTitle(`/courses/${id++}/${route}`, student, allEnabled)).resolves.toBe(`${label} | My Learning Analytics`)
      // Teacher/admin + disabled view: the view title is still shown (preview mode).
      await expect(renderTitle(`/courses/${id++}/${route}`, admin, allDisabled)).resolves.toBe(`${label} | My Learning Analytics`)
      // Processing courses show the course title rather than an unavailable view.
      await expect(renderTitle(`/courses/${id++}/${route}`, admin, allEnabled, 0)).resolves.toBe(courseTitle)
    }
    // Omitted views are not available for teacher preview either.
    const teacher = { ...student, relatedCourses: [{ course_id: id, enrollment_types: ['TeacherEnrollment'] }] }
    await expect(renderTitle(`/courses/${id++}/grades`, teacher, { ra: true, ap: true })).resolves.toBe(courseTitle)
    teacher.relatedCourses[0].course_id = id
    await expect(renderTitle(`/courses/${id++}/grades`, teacher, allDisabled)).resolves.toBe('Grade Distribution | My Learning Analytics')
  } finally {
    globalThis.fetch = originalFetch
  }
})

it('updates the title when navigating between views and back', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      name: 'Synthetic course',
      course_data_loaded: 1,
      course_view_options: { ra: true, ap: true, gd: true }
    })
  })
  const router = createMemoryRouter([{ path: '*', element: <App user={user} /> }], {
    initialEntries: ['/courses/998/grades']
  })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  try {
    await act(async () => {
      root.render(<RouterProvider router={router} />)
      await new Promise(resolve => setTimeout(resolve, 0))
    })
    expect(document.title).toBe('Grade Distribution | My Learning Analytics')
    await act(async () => { await router.navigate('/courses/998/assignments') })
    expect(document.title).toBe('Assignment Planning | My Learning Analytics')
    await act(async () => { await router.navigate(-1) })
    expect(document.title).toBe('Grade Distribution | My Learning Analytics')
    expect(document.head.querySelectorAll('title')).toHaveLength(1)
  } finally {
    await act(async () => root.unmount())
    router.dispose()
    container.remove()
    globalThis.fetch = originalFetch
  }
})

it('uses the generic title while loading and when course access fails', async () => {
  const originalFetch = globalThis.fetch
  let resolveFetch
  globalThis.fetch = jest.fn(() => new Promise(resolve => { resolveFetch = resolve }))
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  try {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/courses/999/grades']}>
          <App user={user} />
        </MemoryRouter>
      )
    })
    expect(document.title).toBe('My Learning Analytics')

    await act(async () => {
      resolveFetch({ ok: false, status: 403, statusText: 'Forbidden' })
    })
    expect(document.title).toBe('My Learning Analytics')
    expect(container.textContent).toContain('You do not have access')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
  }
})
