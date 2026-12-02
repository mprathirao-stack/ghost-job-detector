import { createFileRoute, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { NewNote } from "#/lib/notes";
import { addNote, listNotes } from "#/server/notes";

export const Route = createFileRoute("/notes")({
	loader: () => listNotes(),
	component: Notes,
});

function Notes() {
	const notes = Route.useLoaderData();
	const router = useRouter();
	const [body, setBody] = useState("");
	const [error, setError] = useState<string | null>(null);

	async function onSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const parsed = NewNote.safeParse({ body });
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message ?? "That note isn't valid");
			return;
		}
		await addNote({ data: parsed.data });
		setBody("");
		setError(null);
		await router.invalidate(); // reload the list from the database
	}

	return (
		<div className="mx-auto max-w-3xl px-6 py-10">
			<Card>
				<CardHeader>
					<CardTitle>Notes</CardTitle>
				</CardHeader>
				<CardContent className="space-y-6">
					<form onSubmit={onSubmit} className="space-y-2">
						<Label htmlFor="body">New note</Label>
						<div className="flex gap-2">
							<Input
								id="body"
								value={body}
								onChange={(e) => setBody(e.target.value)}
								placeholder="Write something"
							/>
							<Button type="submit">Add</Button>
						</div>
						{error && <p className="text-destructive text-sm">{error}</p>}
					</form>
					<ul className="space-y-2">
						{notes.map((note) => (
							<li key={note.idNote} className="rounded-md border px-3 py-2">
								<p>{note.body}</p>
								<p className="text-muted-foreground text-xs">
									{new Date(note.createdAt * 1000).toLocaleString()}
								</p>
							</li>
						))}
					</ul>
				</CardContent>
			</Card>
		</div>
	);
}
