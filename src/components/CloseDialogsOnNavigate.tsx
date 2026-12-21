import { Modal } from 'antd'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Dialogs opened with Modal.confirm live outside the React tree, so leaving
// the page does not close them. Close them when the user moves to another
// page, where their actions no longer apply.
export default function CloseDialogsOnNavigate() {
    const { pathname } = useLocation()

    useEffect(() => {
        Modal.destroyAll()
    }, [pathname])

    return null
}
