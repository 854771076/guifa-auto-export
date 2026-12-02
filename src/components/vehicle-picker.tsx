"use client";
import { useEffect, useId, useState } from "react";
import { Car, Search, X } from "lucide-react";
import { inquiryVehicle, type InquiryVehicle } from "@/lib/inquiries";
import { useT } from "@/lib/i18n";

export function VehicleSummary({ vehicle }: { vehicle: InquiryVehicle }) {
  return (
    <div className="inquiry-vehicle-card">
      {vehicle.image ? (
        <img src={vehicle.image} alt="" width={96} height={68} />
      ) : (
        <span className="vehicle-placeholder">
          <Car size={26} />
        </span>
      )}
      <div>
        <strong>{vehicle.title}</strong>
        <small>ID · {vehicle.id}</small>
      </div>
    </div>
  );
}

export default function VehiclePicker({
  value,
  onChange,
  admin = false,
  locked = false,
}: {
  value: InquiryVehicle | null;
  onChange: (vehicle: InquiryVehicle | null) => void;
  admin?: boolean;
  locked?: boolean;
}) {
  const translate = useT();
  const t = (en: string, zh: string) => (admin ? zh : translate(en));
  const id = useId();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [items, setItems] = useState<InquiryVehicle[]>([]);
  const [state, setState] = useState("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setState("loading");
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          admin
            ? `/api/admin/vehicles?limit=10&q=${encodeURIComponent(term)}`
            : `/api/catalog?limit=10&q=${encodeURIComponent(term)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw Error("Unable to load vehicles");
        const data = await response.json();
        setItems((admin ? data.data : data.items).map(inquiryVehicle));
        setState("ready");
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, term, admin, retry]);
  return (
    <div className="vehicle-picker">
      <div className="inquiry-section-label">
        {t("Interested Vehicle", "关联车辆")}{" "}
        {!locked && <span>{t("Optional", "选填")}</span>}
      </div>
      {value ? (
        <div className="vehicle-picker-selected">
          <VehicleSummary vehicle={value} />
          {!locked && (
            <button
              type="button"
              className="icon-button"
              aria-label={t("Remove vehicle", "取消关联车辆")}
              onClick={() => onChange(null)}
            >
              <X size={18} />
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="vehicle-picker-trigger"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          <Car size={20} />
          <span>{t("Select a vehicle", "搜索并选择车辆")}</span>
          <Search size={17} />
        </button>
      )}
      {!locked && value && (
        <button
          type="button"
          className="text-button vehicle-change"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {t("Change vehicle", "更换关联车辆")}
        </button>
      )}
      {open && (
        <section
          id={id}
          className="vehicle-picker-menu"
          aria-label={t("Select a vehicle", "搜索并选择车辆")}
        >
          <label>
            {t("Search vehicles", "搜索车辆")}
            <input
              autoFocus
              type="search"
              value={term}
              placeholder={t(
                "Brand, model or vehicle ID",
                "输入品牌、车型或车辆编号",
              )}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <div className="vehicle-picker-results" aria-live="polite">
            {state === "loading" ? (
              <p role="status">{t("Loading vehicles…", "正在查找车辆…")}</p>
            ) : state === "error" ? (
              <p role="alert">
                {t("Unable to load vehicles", "车辆加载失败")}{" "}
                <button type="button" onClick={() => setRetry(retry + 1)}>
                  {t("Retry", "重试")}
                </button>
              </p>
            ) : items.length ? (
              items.map((vehicle) => (
                <button
                  type="button"
                  key={vehicle.id}
                  onClick={() => {
                    onChange(vehicle);
                    setOpen(false);
                  }}
                >
                  <VehicleSummary vehicle={vehicle} />
                </button>
              ))
            ) : (
              <p>{t("No vehicles found", "没有匹配车辆，请换个关键字")}</p>
            )}
          </div>
          <small>
            {t(
              "Search by model or ID to find a specific vehicle.",
              "每次显示最多 10 辆，请用车型或编号缩小范围。",
            )}
          </small>
          <button
            type="button"
            className="text-button"
            onClick={() => setOpen(false)}
          >
            {t("Cancel", "收起")}
          </button>
        </section>
      )}
    </div>
  );
}
