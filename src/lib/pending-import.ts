// Hands a file picked elsewhere (e.g. the home screen) to the create screen without a second picker.
let pending: File | null = null;
export const setPendingImport = (f: File) => { pending = f; };
export const takePendingImport = () => { const f = pending; pending = null; return f; };
