import { useState, useEffect } from 'react'
import {
  getCustomPrompts,
  addPrompt,
  updatePrompt,
  deletePrompt,
} from '../../services/custom-prompts.mjs'

export function PromptsManagePart() {
  const [prompts, setPrompts] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editPrompt, setEditPrompt] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrompt, setNewPrompt] = useState('')

  const loadPrompts = () => getCustomPrompts().then(setPrompts)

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

  return (
    <div className="prompts-container">
      <div className="prompts-header">
        <strong>提示词管理</strong>
        <button className="btn-sm btn-sm--accent" onClick={() => setIsAdding(true)}>
          + 新增
        </button>
      </div>

      {isAdding && (
        <div className="prompt-form glass-card">
          <input
            className="prompt-input"
            placeholder="提示词名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <textarea
            className="prompt-input"
            placeholder="提示词内容（可用 {{content}} 表示页面内容，{{lang}} 表示语言）"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            rows={3}
          />
          <div className="prompt-form-actions">
            <button className="btn-sm btn-sm--accent" onClick={handleAdd}>
              保存
            </button>
            <button className="btn-sm" onClick={() => setIsAdding(false)}>
              取消
            </button>
          </div>
        </div>
      )}

      {prompts.map((p) => (
        <div key={p.id} className="prompt-card">
          {editingId === p.id ? (
            <div className="prompt-card__edit-fields">
              <input
                className="prompt-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <textarea
                className="prompt-input"
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                rows={3}
              />
              <div className="prompt-form-actions">
                <button className="btn-sm btn-sm--accent" onClick={handleSaveEdit}>
                  保存
                </button>
                <button className="btn-sm" onClick={() => setEditingId(null)}>
                  取消
                </button>
              </div>
            </div>
          ) : (
            <div className="prompt-card__row">
              <span className="prompt-card__name">{p.name}</span>
              <div className="prompt-card__actions">
                <button className="btn-sm" onClick={() => handleEdit(p)}>
                  编辑
                </button>
                <button className="btn-sm btn-sm--danger" onClick={() => handleDelete(p.id)}>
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

export default PromptsManagePart
