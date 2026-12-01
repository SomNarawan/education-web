import { App as AntdApp, ConfigProvider } from 'antd'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { applyAppColorVariables } from './config/appColors'
import { toastConfig } from './config/toast'
import { AddressMasterDataProvider } from './context/AddressMasterDataContext'
import { AuthProvider } from './context/AuthContext'
import 'antd/dist/reset.css'
import './styles.css'

applyAppColorVariables()
ConfigProvider.config({
  holderRender: (children) => (
    <AntdApp notification={toastConfig}>{children}</AntdApp>
  ),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <AddressMasterDataProvider>
        <App />
      </AddressMasterDataProvider>
    </AuthProvider>
  </StrictMode>,
)
