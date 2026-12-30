import { PROJECTS, SITE } from '../data/projects';

interface HomePageProps {
	onNavigate: (hash: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
	return (
		<main className="home-shell">
			<header className="site-header">
				<div className="site-identity">
					<h1 className="site-name">{SITE.name}</h1>
					<span className="site-meta">
						{SITE.handle} · {SITE.location}
					</span>
				</div>
				<nav className="site-nav" aria-label="Links">
					<a href={SITE.github} target="_blank" rel="noreferrer">
						github
					</a>
				</nav>
			</header>

			<section className="section-block" aria-labelledby="projects-heading">
				<h2 id="projects-heading" className="section-heading">
					Projects
				</h2>
				<div className="project-list">
					{PROJECTS.map((project) => (
						<article
							key={project.id}
							className={`project-row${project.route ? ' interactive' : ''}`}
							onClick={() => {
								if (project.route) onNavigate(project.route);
							}}
						>
							<div className="project-main">
								<div className="project-title-line">
									<span className="project-name">{project.name}</span>
									{project.status && (
										<span className="project-badge">{project.status}</span>
									)}
								</div>
								<p className="project-tagline">{project.tagline}</p>
								<div className="project-tags">
									{project.stack.map((item) => (
										<span key={item} className="tag">
											{item}
										</span>
									))}
								</div>
							</div>

							<div
								className="project-actions"
								onClick={(e) => e.stopPropagation()}
							>
								<div className="project-ext-links">
									{project.links.map((link) => (
										<a
											key={link.href}
											href={link.href}
											target="_blank"
											rel="noreferrer"
										>
											{link.label}
										</a>
									))}
								</div>
								{project.route && (
									<a
										className="launch-link"
										href={project.route}
										onClick={(e) => {
											e.preventDefault();
											onNavigate(project.route!);
										}}
									>
										open →
									</a>
								)}
							</div>
						</article>
					))}
				</div>
			</section>
		</main>
	);
}
