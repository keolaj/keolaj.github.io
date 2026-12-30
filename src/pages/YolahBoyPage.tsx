import { useRef } from 'react';
import { PROJECTS, SITE } from '../data/projects';

interface YolahBoyPageProps {
	onNavigate: (hash: string) => void;
}

export function YolahBoyPage({ onNavigate }: YolahBoyPageProps) {
	const iframeRef = useRef<HTMLIFrameElement | null>(null);
	const project = PROJECTS.find((p) => p.id === 'yolahboy');
	const debuggerUrl = `${import.meta.env.BASE_URL}yolahboy/index.html`;

	return (
		<div className="project-view-shell">
			<header className="topbar">
				<div className="topbar-left">
					<a
						className="back-link"
						href="#/"
						onClick={(e) => {
							e.preventDefault();
							onNavigate('#/');
						}}
					>
						← projects
					</a>
					<span className="breadcrumb">
						{SITE.handle} / <strong>yolahboy</strong>
					</span>
				</div>
				<div className="topbar-right">
					{project?.links.map((link) => (
						<a key={link.href} href={link.href} target="_blank" rel="noreferrer">
							{link.label}
						</a>
					))}
					<a href={debuggerUrl} target="_blank" rel="noreferrer">
						standalone ↗
					</a>
				</div>
			</header>

			<main className="debugger-stage">
				<iframe
					ref={iframeRef}
					className="debugger-embed"
					src={debuggerUrl}
					title="YolahBoy WebAssembly Debugger"
					onLoad={() => iframeRef.current?.focus()}
				/>

				{project?.writeup && project.writeup.length > 0 && (
					<section className="writeup-section" aria-label="Technical notes">
						<h2>Notes</h2>
						{project.writeup.map((paragraph, idx) => (
							<p key={idx}>{paragraph}</p>
						))}
					</section>
				)}
			</main>
		</div>
	);
}
