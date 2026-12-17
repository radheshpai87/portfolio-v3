import { projects } from '../data';

// The work list shows one project at a time. This is the full list for screen readers and search engines.
export default function ProjectIndex() {
  return (
    <nav className="sr-only" aria-label="All projects">
      <h2>All projects by Radhesh Pai</h2>
      <ul>
        {projects.map((p) => (
          <li key={p.id}>
            {p.live || p.github ? (
              <a href={p.live || p.github} tabIndex={-1}>
                {p.title}
              </a>
            ) : (
              p.title
            )}
            : {p.description}
          </li>
        ))}
      </ul>
    </nav>
  );
}
