export interface ProjectLink {
	label: string;
	href: string;
}

export interface ProjectEntry {
	id: string;
	name: string;
	route?: string;
	tagline: string;
	stack: string[];
	status?: string;
	links: ProjectLink[];
	/**
	 * Optional technical writeup paragraphs rendered below the interactive view.
	 * Add paragraphs here whenever you're ready to document architecture/implementation notes.
	 */
	writeup?: string[];
}

export const SITE = {
	name: 'Solomon Keola Jarvegren',
	handle: 'keolaj',
	location: 'Seattle, WA',
	github: 'https://github.com/keolaj',
};

export const PROJECTS: ProjectEntry[] = [
	{
		id: 'yolahboy',
		name: 'yolahboy',
		route: '#/yolahboy',
		tagline: 'DMG Game Boy emulator core in C with a WebAssembly debugger.',
		stack: ['C', 'WebAssembly', 'Emscripten', 'AudioWorklet'],
		status: 'live wasm',
		links: [
			{ label: 'core', href: 'https://github.com/keolaj/yolahboy-core' },
			{ label: 'debugger', href: 'https://github.com/keolaj/yolahboy-debugger' },
		],
		// Add technical summary paragraphs here later:
		// writeup: [
		//   '...',
		// ],
	},
];
