import { type IntegrationLogo, IntegrationsTicker } from "./IntegrationsTicker";
import { CONTACT_URL } from "./links";
import { RollButton } from "./RollButton";
import { Eyebrow } from "./SectionHeading";

const img = (id: string, width: number, height: number, alt: string, tone: 1 | 2): IntegrationLogo => ({
  src: `/sites/verity/images/${id}.png`,
  width,
  height,
  alt,
  tone,
});

const ROWS: readonly { logos: readonly IntegrationLogo[]; reverse: boolean }[] = [
  {
    reverse: false,
    logos: [
      img("aw6vUL6kqQeXo5GT8BbNBZ906n0", 212, 212, "Trello logo", 1),
      img("iW2iFCmlTOWNcVE5F4P9z039Er4", 210, 218, "Notion logo", 2),
      img("yX0SMP5sEvnclHXL5y7qz4dpCE", 219, 218, "Slack logo", 1),
      img("o8VMAwnJUdFUQK1ojWovnJhwVf8", 213, 218, "Google logo", 2),
      img("7yzABrV8CoPWcPBvXVmPdtNMMoA", 219, 152, "Salesforce logo", 1),
      img("UoyNDfydIWfawpsh19DQ4TYR9Y", 219, 218, "Zapier logo", 2),
    ],
  },
  {
    reverse: true,
    logos: [
      img("4A7ndtB4jyoGw9zeq97NxBM3I", 219, 218, "Linear logo", 2),
      img("jshXiweMqXSeqPH12W8sn4PNLsk", 219, 218, "Intercom logo", 1),
      img("1zBxt3uf4kweGHA4EIACkTc", 219, 185, "Dropbox logo", 2),
      img("J94PrGNicGF26KPKu9jfP5dcqw", 219, 218, "Jira logo", 1),
      img("fQbVkZKvckSsZVjb8CI54cj8Fk0", 219, 191, "Google Drive logo", 2),
      img("gY1j3fobJStj2a3SEySJZhdB3AI", 220, 202, "HubSpot logo", 1),
    ],
  },
  {
    reverse: false,
    logos: [
      img("F9eeV6FaNhUp0fuy8LEQAWm0b2Q", 159, 218, "Google Sheets logo", 1),
      img("7fya2M7etlutdjpzkZDDhWamDg", 209, 218, "HubSpot logo", 2),
      img("F9eeV6FaNhUp0fuy8LEQAWm0b2Q", 159, 218, "Google Sheets logo", 1),
      img("7fya2M7etlutdjpzkZDDhWamDg", 209, 218, "HubSpot logo", 2),
      img("8jIW34fXyBsukgdgPhjKiA6z7JQ", 219, 213, "GitHub logo", 2),
      img("ezIyvv2RzM2vmeFO5KnjwHUAQ", 219, 182, "Dropbox logo", 1),
    ],
  },
];

export function Integrations() {
  return (
    <section data-framer-name="Integrations" className="flex flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 overflow-clip tab:flex-row">
        <div className="flex w-full flex-col items-start gap-6 tab:w-auto tab:min-w-0 tab:flex-[0.45]">
          <div className="flex w-full flex-col items-start gap-3">
            <Eyebrow>Integrations</Eyebrow>
            <h2 className="w-full max-w-[650px] text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-5xl desk:leading-[1.05]">
              Works with the tools <span className="text-v-muted">you already use.</span>
            </h2>
            <p className="w-full max-w-[440px] text-base leading-[1.45] text-v-muted">
              Connect your stack in one click. Verity plugs into 100+ apps — and an open API for everything else.
            </p>
          </div>
          <RollButton href={CONTACT_URL}>Get started free</RollButton>
        </div>
        <div className="flex w-full flex-col gap-2 overflow-clip [mask-image:linear-gradient(270deg,transparent_0%,#000_10%,#000_90%,transparent_100%)] tab:w-auto tab:min-w-0 tab:flex-[0.55]">
          {ROWS.map((row, index) => (
            <IntegrationsTicker key={index} logos={row.logos} reverse={row.reverse} />
          ))}
        </div>
      </div>
    </section>
  );
}
