import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import {
  getCustomPrompts,
  addPrompt,
  updatePrompt,
  deletePrompt,
} from '../../services/custom-prompts.mjs'

export function PromptsManagePart({ onPromptsChange } = {}) {
  const [prompts, setPrompts] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editPrompt, setEditPrompt] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrompt, setNewPrompt] = useState('')

  const loadPrompts = () =>
    getCustomPrompts().then((p) => {
      setPrompts(p)
      if (onPromptsChange) onPromptsChange()
    })

  useEffect(() => {
    loadPrompts()
  }, [])

  const handleAdd = async () => {
    if (!newName.trim() || !newPrompt.trim()) return
    await addPrompt(newName.trim(), newPrompt.trim())
    setNewName('')
    setNewPrompt('')
    setIsAdding(false)
    loadPrompts()
  }

  const handleEdit = (p) => {
    setEditingId(p.id)
    setEditName(p.name)
    setEditPrompt(p.prompt)
  }

  const handleSaveEdit = async () => {
    if (!editName.trim() || !editPrompt.trim()) return
    await updatePrompt(editingId, editName.trim(), editPrompt.trim())
    setEditingId(null)
    loadPrompts()
  }

  const handleDelete = async (id) => {
    await deletePrompt(id)
    loadPrompts()
  }

  const btnStyle = {
    fontSize: '12px',
    padding: '3px 10px',
    borderRadius: '4px',
    border: '1px solid #ccc',
    cursor: 'pointer',
  }
  const inputStyle = {
    width: '100%',
    marginBottom: '6px',
    padding: '6px',
    boxSizing: 'border-box',
    borderRadius: '4px',
    border: '1px solid #ccc',
  }

  return (
    <div style={{ padding: '10px' }}>
      <div
        style={{
          marginBottom: '10px',
          paddingBottom: '8px',
          borderBottom: '1px solid #ddd',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <strong>提示词管理</strong>
        <button onClick={() => setIsAdding(true)} style={btnStyle}>
          + 新增
        </button>
      </div>

      {isAdding && (
        <div
          style={{
            marginBottom: '10px',
            padding: '10px',
            border: '1px solid #ccc',
            borderRadius: '6px',
            backgroundColor: 'var(--active-color)',
          }}
        >
          <input
            placeholder="提示词名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            style={inputStyle}
          />
          <textarea
            placeholder="提示词内容（可用 {{content}} 表示页面内容，{{lang}} 表示语言）"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            rows={4}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
          <button onClick={handleAdd} style={{ ...btnStyle, marginRight: '6px' }}>
            保存
          </button>
          <button onClick={() => setIsAdding(false)} style={btnStyle}>
            取消
          </button>
        </div>
      )}

      {prompts.map((p) => (
        <div
          key={p.id}
          style={{
            marginBottom: '8px',
            padding: '10px',
            border: '1px solid #eee',
            borderRadius: '6px',
          }}
        >
          {editingId === p.id ? (
            <>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                style={inputStyle}
              />
              <textarea
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                rows={4}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
              <button onClick={handleSaveEdit} style={{ ...btnStyle, marginRight: '6px' }}>
                保存
              </button>
              <button onClick={() => setEditingId(null)} style={btnStyle}>
                取消
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 500 }}>{p.name}</span>
              <div>
                <button onClick={() => handleEdit(p)} style={{ ...btnStyle, marginRight: '6px' }}>
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  style={{ ...btnStyle, color: '#c00', borderColor: '#fcc' }}
                >
                  删除
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

PromptsManagePart.propTypes = {
  onPromptsChange: PropTypes.func,
}

export default PromptsManagePart
