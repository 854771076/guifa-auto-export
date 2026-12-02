"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";
import type { RecordRow } from "@/lib/resources";
import { inquiryStatuses } from "@/lib/inquiries";
import { VehicleSummary } from "./vehicle-picker";

function sentAt(value?: string) {
  return value
    ? new Date(value).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "—";
}
export default function InquiryWorkspace({
  rows,
  onSave,
  onEdit,
  onDelete,
}: {
  rows: RecordRow[];
  onSave: (row: RecordRow) => Promise<void>;
  onEdit: (row: RecordRow) => void;
  onDelete: (row: RecordRow) => void;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const selected = rows.find((row) => row.id === selectedId) || rows[0];
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  function choose(row: RecordRow) {
    if (row.id === selected?.id) {
      setShowDetail(true);
      return;
    }
    if (
      dirty &&
      row.id !== selected.id &&
      !window.confirm("当前跟进修改尚未保存，是否放弃修改并切换询盘？")
    )
      return;
    setSelectedId(row.id);
    setShowDetail(true);
    setDirty(false);
  }
  return (
    <div className={`inquiry-workspace ${showDetail ? "show-detail" : ""}`}>
      <div className="inquiry-queue" aria-label="客户询盘列表">
        {rows.map((row) => (
          <button
            type="button"
            key={row.id}
            disabled={saving}
            className={row.id === selected?.id ? "selected" : ""}
            aria-pressed={row.id === selected?.id}
            onClick={() => choose(row)}
          >
            <div className="inquiry-queue-heading">
              <strong>{row.data.name || row.data.email}</strong>
              <time dateTime={row.created_at}>{sentAt(row.created_at)}</time>
            </div>
            <span className="inquiry-queue-vehicle">
              {row.data.vehicleSnapshot?.title ||
                row.data.vehicle ||
                "通用购车咨询"}
            </span>
            <p>{row.data.message}</p>
            <span
              className={`inquiry-status status-${row.data.status || "new"}`}
            >
              {inquiryStatuses[row.data.status] || "新询盘"}
            </span>
          </button>
        ))}
      </div>
      {selected && (
        <InquiryDetail
          key={selected.id}
          row={selected}
          onSave={onSave}
          onSaving={setSaving}
          onDirty={setDirty}
          onEdit={onEdit}
          onDelete={onDelete}
          onBack={() => setShowDetail(false)}
        />
      )}
    </div>
  );
}
function InquiryDetail({
  row,
  onSave,
  onSaving,
  onDirty,
  onEdit,
  onDelete,
  onBack,
}: {
  row: RecordRow;
  onSave: (row: RecordRow) => Promise<void>;
  onSaving: (saving: boolean) => void;
  onDirty: (dirty: boolean) => void;
  onEdit: (row: RecordRow) => void;
  onDelete: (row: RecordRow) => void;
  onBack: () => void;
}) {
  const d = row.data;
  const [status, setStatus] = useState(d.status || "new");
  const [notes, setNotes] = useState(d.notes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const snapshot = d.vehicleSnapshot;
  const phone = String(d.phone || "").replace(/[^+\d]/g, "");
  const whatsapp = String(d.whatsapp || "").replace(/\D/g, "");
  return (
    <article className="inquiry-case">
      <button
        type="button"
        className="text-button inquiry-back"
        onClick={onBack}
      >
        <ArrowLeft size={16} />
        返回询盘列表
      </button>
      <header className="inquiry-case-header">
        <div>
          <span className="eyebrow">客户询盘</span>
          <h2>{d.name || "未填写姓名"}</h2>
          <p>
            <time dateTime={row.created_at}>{sentAt(row.created_at)}</time>
            <span> · {d.carId ? "车辆咨询" : "通用咨询"}</span>
          </p>
        </div>
        <button
          type="button"
          className="secondary-action"
          disabled={saving}
          onClick={() => onEdit(row)}
        >
          <Pencil size={15} />
          编辑资料
        </button>
      </header>
      <section className="inquiry-contact-section" aria-label="客户联系方式">
        <a href={`mailto:${encodeURIComponent(d.email || "")}`}>
          <Mail size={17} />
          <span>
            <small>电子邮箱</small>
            <strong>{d.email || "未填写"}</strong>
          </span>
        </a>
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={17} />
            <span>
              <small>WhatsApp</small>
              <strong>{d.whatsapp}</strong>
            </span>
            <ExternalLink size={14} />
          </a>
        )}
        {d.phone && (
          <a href={`tel:${phone}`}>
            <Phone size={17} />
            <span>
              <small>联系电话</small>
              <strong>{d.phone}</strong>
            </span>
          </a>
        )}
        {d.wechat && (
          <div>
            <MessageCircle size={17} />
            <span>
              <small>微信</small>
              <strong>{d.wechat}</strong>
            </span>
          </div>
        )}
      </section>
      {(d.country || d.company || d.budget) && (
        <dl className="inquiry-facts">
          {[
            ["国家 / 地区", d.country],
            ["公司", d.company],
            ["预算", d.budget],
          ]
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
      )}
      <section className="inquiry-case-section">
        <div className="inquiry-section-heading">
          <h3>关联车辆</h3>
          {row.vehicle_id && (
            <Link
              href={`/cars/${encodeURIComponent(row.vehicle_id)}`}
              target="_blank"
            >
              查看车辆
              <ExternalLink size={14} />
            </Link>
          )}
        </div>
        {snapshot ? (
          <VehicleSummary vehicle={snapshot} />
        ) : (
          <p className="inquiry-neutral">
            {d.vehicle || "未指定车辆，客户咨询整体购车需求。"}
          </p>
        )}
        {d.carId && !row.vehicle_id && (
          <small className="muted">原车辆已删除，保留提交时的信息。</small>
        )}
      </section>
      <section className="inquiry-case-section">
        <h3>客户需求</h3>
        <div className="inquiry-message">{d.message || "未填写需求"}</div>
      </section>
      <form
        className="inquiry-followup"
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          setSaving(true);
          onSaving(true);
          setError("");
          try {
            await onSave({ ...row, data: { ...d, status, notes } });
            onDirty(false);
          } catch (err) {
            setError(err instanceof Error ? err.message : "保存失败，请重试");
          } finally {
            setSaving(false);
            onSaving(false);
          }
        }}
      >
        <h3>
          跟进处理 <span>仅后台可见</span>
        </h3>
        <label>
          跟进状态
          <select
            value={status}
            disabled={saving}
            onChange={(e) => {
              setStatus(e.target.value);
              onDirty(true);
            }}
          >
            {Object.entries(inquiryStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          内部跟进记录
          <textarea
            rows={3}
            value={notes}
            maxLength={10000}
            disabled={saving}
            onChange={(e) => {
              setNotes(e.target.value);
              onDirty(true);
            }}
            placeholder="记录客户反馈、报价结果和下一步安排…"
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="inquiry-followup-actions">
          <button
            type="button"
            className="text-button inquiry-delete"
            disabled={saving}
            onClick={() => onDelete(row)}
          >
            <Trash2 size={15} />
            删除询盘
          </button>
          <button type="submit" className="button" disabled={saving}>
            <Check size={16} />
            {saving ? "正在保存…" : "保存跟进"}
          </button>
        </div>
      </form>
    </article>
  );
}
