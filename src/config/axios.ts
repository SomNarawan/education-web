import axios from 'axios'
import {
    authProvider,
    authStorageKeys,
    clearStoredAuth,
    portalLoginUrl,
} from './auth'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
})

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(authStorageKeys.token)

    if (config.data instanceof FormData) {
        delete config.headers['Content-Type']
    }

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    } else {
        delete config.headers.Authorization
    }

    // The role picked in the header menu. Switching roles keeps the same
    // token, so the API reads the active role from here (it accepts only a
    // role the user holds) and checks permissions against it.
    const currentRole = localStorage.getItem(authStorageKeys.currentRole)

    if (token && currentRole) {
        config.headers['X-Current-Role'] = currentRole
    } else {
        delete config.headers['X-Current-Role']
    }

    return config
})

// A 401 on these does not mean the session is over.
const authEndpoints = ['/auth/portal-login', '/auth/logout']

let redirectingToLogin = false

// A file download (responseType 'blob') gets its JSON error body as a Blob.
// Turn it back into the object, so every failed request reads the same way.
async function parseBlobErrorBody(error: unknown): Promise<void> {
    if (!axios.isAxiosError(error) || !error.response) return

    const { data } = error.response

    if (!(data instanceof Blob) || !data.type.includes('json')) return

    try {
        error.response.data = JSON.parse(await data.text())
    } catch {
        // Not JSON after all: leave the body as it came.
    }
}

// A 401 for a request that carried a token: the session ended (logged out,
// expired, or withdrawn in the portal). Start over at the login page.
api.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
        await parseBlobErrorBody(error)

        if (
            axios.isAxiosError(error) &&
            error.response?.status === 401 &&
            error.config?.headers?.Authorization &&
            !authEndpoints.some((path) => error.config?.url?.endsWith(path))
        ) {
            clearStoredAuth()

            if (!redirectingToLogin) {
                redirectingToLogin = true
                window.location.assign(
                    authProvider === 'portal'
                        ? portalLoginUrl
                        : import.meta.env.BASE_URL,
                )
            }
        }

        return Promise.reject(error)
    },
)

export default api
