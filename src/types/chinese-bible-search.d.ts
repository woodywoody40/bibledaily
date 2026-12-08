declare module 'chinese-bible-search' {
    const bibleSearch: {
        setOptions: (options: {
            onError: (err: string, source?: string) => void;
            onTitle: (title: string) => void;
            onTextLine: (prefix: string, text: string) => void;
        }) => void;
        indexSearch: (reference: string) => void;
    };
    export default bibleSearch;
}
