import { boot } from 'quasar/wrappers'
import axios from 'axios'

const api = axios.create({
  timeout: 10000
})

/*
 * Request Handler fuer AXIOS Anfragen
 */
const requestHandler = (request) => {
  request.baseURL = getBaseUrl()

  return request
}

/*
 * Response Handler fuer AXIOS Anfragen
 */
const responseHandler = (response) => {
  return response
}

/*
 * Error Handling fuer AXIOS Anfragen
 */
const errorHandler = (error) => {
  if (error.response) {
    // Server hat nicht mit 4xx geantwortet.
    console.log(error.response.data)
    console.log(error.response.status)
    console.log(error.response.headers)
  } else if (error.request) {
    // Anfrage konnte nicht an Server uebermittelt werden.
    console.log(error.request)
  } else {
    // ein Fehler ist aufgetreten.
    console.log('Error', error.message)
  }

  // im Fehlerfall in der Browserkonsole die Fehlermeldung (Stacktrace) ausgeben.
  console.log(error)
  return Promise.reject(error)
}

/*
 * Wird aufgerufen, bevor AXIOS die Anfrage sendet.
 */
api.interceptors.request.use(
  (request) => requestHandler(request),
  (error) => errorHandler(error)
)

/*
 * Wird aufgerufen, bevor AXIOS die Antwort erhaelt.
 */
api.interceptors.response.use(
  (response) => responseHandler(response),
  (error) => errorHandler(error)
)

/*
 * Ermittelt die API URL vom Backend.
 * In DEV Modus wird die URL aus der quasar.conf.js verwendet.
 */
export function getBaseUrl () {
  const pathName = window.location.pathname.replace('/', '')
  let baseUrl = window.location.origin + pathName.replace('index.html', '') + '/rest'
  if (process.env.DEV) {
    baseUrl = process.env.DEV_API
  }
  return baseUrl
}

export default boot(({ app }) => {
  // for use inside Vue files (Options API) through this.$axios and this.$api

  app.config.globalProperties.$axios = axios
  // ^ ^ ^ this will allow you to use this.$axios (for Vue Options API form)
  //       so you won't necessarily have to import axios in each vue file

  app.config.globalProperties.$api = api
  // ^ ^ ^ this will allow you to use this.$api (for Vue Options API form)
  //       so you can easily perform requests against your app's API

  api.defaults.headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json'
  }
})

export { axios, api }
