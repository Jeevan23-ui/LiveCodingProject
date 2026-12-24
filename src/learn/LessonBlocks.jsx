import { useId, useState } from "react";
import HashMapExercise from "../components/HashMapExercise";
import HashMapTrace from "../components/HashMapTrace";

function ChoiceCheck({ block, onPass }) {
    const questionId = useId();
    const [choice, setChoice] = useState(null);
    const [checked, setChecked] = useState(false);
    function check(event) {
        event.preventDefault();
        setChecked(true);
        if (choice === block.answer) onPass?.();
    }
    return <form onSubmit={check}>
        <fieldset className="lesson-question">
            <legend>{block.question}</legend>
            {block.options.map((option, index) => <label key={option}>
                <input type="radio" name={questionId} checked={choice === index} onChange={() => {
                    setChoice(index);
                    setChecked(false);
                }} />{option}
            </label>)}
        </fieldset>
        <button className="btn" disabled={choice === null}>Check answer</button>
        <p role="status">{checked && (choice === block.answer ? block.feedback : block.nudge)}</p>
    </form>;
}

const renderers = {
    explanation: ({ block }) => <p>{block.text}</p>,
    choice: ChoiceCheck,
    "hash-trace": HashMapTrace,
    "hash-exercise": HashMapExercise,
};

export default function LessonBlocks({ lesson, onComplete }) {
    return lesson.blocks.map(block => {
        const Block = renderers[block.type];
        return <Block key={block.id} block={block} onPass={block.id === lesson.completionBlock ? onComplete : undefined} />;
    });
}
