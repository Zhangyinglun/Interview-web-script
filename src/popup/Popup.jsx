import '@picocss/pico'
import { useState, useEffect } from 'react'
import {
  getUserConfig,
  setUserConfig,
  ThemeMode,
  openRouterApiModelKeys,
  Models,
} from '../config/index.mjs'
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs'
import 'react-tabs/style/react-tabs.css'
import './styles.scss'
import { useTranslation } from 'react-i18next'
import { getPreferredLanguageKey } from '../config/index.mjs'
import { useWindowTheme } from '../hooks/use-window-theme.mjs'
import { isMobile } from '../utils/index.mjs'
import PromptsManagePart from './sections/PromptsManagePart'

function Popup() {
  const { i18n } = useTranslation()
  const [config, setConfig] = useState(null)
  const [tabIndex, setTabIndex] = useState(0)
  const theme = useWindowTheme()

  useEffect(() => {
    getPreferredLanguageKey().then((lang) => {
      i18n.changeLanguage(lang)
    })
    getUserConfig().then(setConfig)
  }, [])

  useEffect(() => {
    if (!config) return
    document.documentElement.dataset.theme = config.themeMode === 'auto' ? theme : config.themeMode
  }, [config?.themeMode, theme])

  const updateConfig = (updates) => {
    setConfig((prev) => ({ ...prev, ...updates }))
    setUserConfig(updates)
  }

  if (!config) return null

  const search = new URLSearchParams(window.location.search)
  const popup = !isMobile() && search.get('popup')

  return (
    <div className={popup === 'true' ? 'container-popup-mode' : 'container-page-mode'}>
      <Tabs
        selectedTabClassName="popup-tab--selected"
        selectedIndex={tabIndex}
        onSelect={(index) => setTabIndex(index)}
      >
        <TabList>
          <Tab className="popup-tab">设置</Tab>
          <Tab className="popup-tab">提示词管理</Tab>
        </TabList>

        <TabPanel>
          {/* OpenRouter API Key */}
          <label>
            <legend>OpenRouter API Key</legend>
            <span style={{ display: 'flex', gap: '5px' }}>
              <input
                type="password"
                value={config.openRouterApiKey}
                placeholder="sk-or-..."
                onChange={(e) => updateConfig({ openRouterApiKey: e.target.value })}
              />
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="nofollow noopener noreferrer"
              >
                <button type="button" style={{ whiteSpace: 'nowrap' }}>
                  获取
                </button>
              </a>
            </span>
          </label>

          {/* 模型选择 */}
          <label>
            <legend>模型</legend>
            <select required onChange={(e) => updateConfig({ modelName: e.target.value })}>
              {openRouterApiModelKeys.map((key) => (
                <option key={key} value={key} selected={key === config.modelName}>
                  {Models[key]?.desc || key}
                </option>
              ))}
            </select>
          </label>

          {/* 主题 */}
          <label>
            <legend>主题</legend>
            <select required onChange={(e) => updateConfig({ themeMode: e.target.value })}>
              {Object.entries(ThemeMode).map(([key, val]) => (
                <option key={key} value={key} selected={key === config.themeMode}>
                  {val}
                </option>
              ))}
            </select>
          </label>

          {/* Temperature */}
          <label>
            <legend>Temperature: {config.temperature}</legend>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={config.temperature}
              onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
            />
          </label>
        </TabPanel>

        <TabPanel>
          <PromptsManagePart />
        </TabPanel>
      </Tabs>
    </div>
  )
}

export default Popup
