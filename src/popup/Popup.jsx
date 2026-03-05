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
          <div className="glass-card field-row">
            <label className="field-label" htmlFor="api-key-input">
              OpenRouter API Key
            </label>
            <span className="input-with-action">
              <input
                id="api-key-input"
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
                <button type="button" className="btn-sm btn-sm--accent">
                  获取
                </button>
              </a>
            </span>
          </div>

          {/* 模型选择 */}
          <div className="glass-card field-row">
            <label className="field-label" htmlFor="model-select">
              模型
            </label>
            <select
              id="model-select"
              required
              onChange={(e) => updateConfig({ modelName: e.target.value })}
            >
              {openRouterApiModelKeys.map((key) => (
                <option key={key} value={key} selected={key === config.modelName}>
                  {Models[key]?.desc || key}
                </option>
              ))}
            </select>
          </div>

          {/* Temperature */}
          <div className="glass-card field-row">
            <div className="slider-label">
              <label className="slider-text" htmlFor="temperature-input">
                Temperature
              </label>
              <span className="slider-value">{config.temperature}</span>
            </div>
            <input
              id="temperature-input"
              type="range"
              className="slider"
              min="0"
              max="2"
              step="0.1"
              value={config.temperature}
              style={{ '--slider-pct': ((config.temperature / 2) * 100).toFixed(1) }}
              onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
            />
          </div>

          {/* 主题 */}
          <div className="glass-card field-row">
            <label className="field-label" htmlFor="theme-select">
              主题
            </label>
            <select
              id="theme-select"
              required
              onChange={(e) => updateConfig({ themeMode: e.target.value })}
            >
              {Object.entries(ThemeMode).map(([key, val]) => (
                <option key={key} value={key} selected={key === config.themeMode}>
                  {val}
                </option>
              ))}
            </select>
          </div>
        </TabPanel>

        <TabPanel>
          <PromptsManagePart />
        </TabPanel>
      </Tabs>
    </div>
  )
}

export default Popup
