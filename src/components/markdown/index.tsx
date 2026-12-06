import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Markdown({ children }: { children: string }) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
                // Wide tables scroll inside their own block instead of widening the page.
                table: ({ node: _node, ...props }) => (
                    <div className="typeset-scroll">
                        <table {...props} />
                    </div>
                ),
            }}
        >
            {children}
        </ReactMarkdown>
    );
}
