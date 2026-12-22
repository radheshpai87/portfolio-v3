import './LabStills.css';

/** The server and my devices as pictures and prose: for phones, and for browsers without WebGL. */
export default function LabStills({ n, days }) {
  return (
    <div className="stills">
      <figure>
        <img src="/lab/macbook.webp" width="1100" height="783" loading="lazy" decoding="async" alt="My 2012 MacBook Pro with its bottom cover off, showing the logic board, fans and battery" />
        <figcaption>On a desktop, you can take this apart in 3D.</figcaption>
      </figure>

      <p className="stills-lead">
        A 2012 MacBook Pro with a worn battery, running Alpine Linux and {n.containers} containers.
      </p>
      <p>
        {days > 1 && `It has been up for ${days} days. `}Right now it is {Math.round(n.cpu_pct ?? 0)}% busy at {n.cpu_temp_c ?? '–'}°C, using {(n.mem_used_kb / 1048576).toFixed(1)} of its 8 GB.
      </p>
      <p>
        It hosts restaurant software, a clinic and its demo, Naksha 3D, a point of sale, a property showcase, my agency’s site and this page.
      </p>
      <p>
        No port is open to the internet. The laptop dials out to Cloudflare and visitors come back down that tunnel; I get in over Tailscale. The clinic and restaurant databases are encrypted and backed up every night.
      </p>

      <div className="stills-item">
        <img src="/lab/zephyrus.webp" width="900" height="759" loading="lazy" decoding="async" alt="ROG Zephyrus G16, open" />
        <h3>ROG Zephyrus G16</h3>
        <p>What I work on. Core i7-13620H, RTX 4060, 32 GB of memory and a 512 GB SSD, running Omarchy with Hyprland.</p>
      </div>

      <div className="stills-item stills-item--phone">
        <img src="/lab/s23.webp" width="399" height="846" loading="lazy" decoding="async" alt="Galaxy S23 Ultra, from the back" />
        <div>
          <h3>Galaxy S23 Ultra</h3>
          <p>What’s in my pocket. Android 17, 12 GB of memory, 256 GB of storage.</p>
        </div>
      </div>
    </div>
  );
}
