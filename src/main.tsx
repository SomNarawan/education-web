import { App as AntdApp, ConfigProvider } from 'antd'
import thTH from 'antd/locale/th_TH'
import dayjs from 'dayjs'
import 'dayjs/locale/th'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { renderRequiredFormMark } from './components/custom/RequiredFormMark'
import { applyAppColorVariables } from './config/appColors'
import { toastConfig } from './config/toast'
import { AddressMasterDataProvider } from './context/AddressMasterDataContext'
import { AuthProvider } from './context/AuthContext'
import 'antd/dist/reset.css'
import './styles.css'

applyAppColorVariables()
dayjs.locale('th')

// One place for what every antd component shares: Thai texts (pagination,
// empty tables, pickers) and the required mark after each required label.
const formConfig = { requiredMark: renderRequiredFormMark }

ConfigProvider.config({
  holderRender: (children) => (
    <ConfigProvider locale={thTH} form={formConfig}>
      <AntdApp notification={toastConfig}>{children}</AntdApp>
    </ConfigProvider>
  ),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider locale={thTH} form={formConfig}>
      <AuthProvider>
        <AddressMasterDataProvider>
          <App />
        </AddressMasterDataProvider>
      </AuthProvider>
    </ConfigProvider>
  </StrictMode>,
)
