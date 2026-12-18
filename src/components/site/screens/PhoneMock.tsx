import { getScreens } from "@/i18n/server";
import p from "./phone.module.css";

/**
 * Téléphone posé à côté de l'ordinateur : l'espace patient sur mobile.
 * Dessiné à 180px de large puis mis à l'échelle en CSS (unités de
 * conteneur), comme les écrans de l'ordinateur.
 */
export default function PhoneMock() {
  const t = getScreens().phone;
  return (
    <div className={p.box}>
      <div className={p.phone}>
        <div className={p.screen}>
          <div className={p.notch}>
            <i />
          </div>
          <div className={p.body}>
            <h6>{t.greeting}</h6>
            <div className={p.card}>
              <small>{t.appointmentLabel}</small>
              <b>{t.appointmentDate}</b>
              <span>{t.appointmentType}</span>
            </div>
            <div className={p.card}>
              <small>{t.insolesLabel}</small>
              <b>{t.insolesDelivered}</b>
              <span>{t.insolesCheck}</span>
            </div>
            <div className={p.cta}>{t.cta}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
