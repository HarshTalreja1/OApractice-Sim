package com.oa;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.UUID;

final class Prompts {
    private Prompts() {}

    private static final String MCQ_RULES = """

        OUTPUT: return ONLY valid JSON (no markdown) in exactly this shape:
        {"questions":[{"id":1,"section":"<section>","topic":"<topic>","difficulty":"Easy|Medium|Hard",
        "question":"<full question text; put code inside the text with \\n for newlines>",
        "options":["<opt A>","<opt B>","<opt C>","<opt D>"],"answerIndex":0,
        "explanation":"<2-3 line working/solution>"}]}

        RULES:
        - Exactly 50 questions, ids 1 to 50, grouped by section in the order given.
        - Exactly 4 options, no "A)" prefixes. answerIndex is 0-3 and MUST be correct: solve every question
          fully before writing the answer; avoid ambiguous questions. Spread correct answers evenly over positions.
        - Self-contained text only (no images). No duplicate or near-duplicate questions.
        - Difficulty mix: about 40%% Easy, 40%% Medium, 20%% Hard, like a real service-company plus product-company OA.
        - Style: real questions of TCS NQT, Infosys, Wipro, Cognizant, Accenture, Capgemini, AMCAT, Amazon and
          Microsoft online assessments. Realistic numbers, realistic distractors, no trivia.
        - Variation token (use it to make this test different from earlier ones): %s
        """;

    static String generate(String cat) {
        String seed = UUID.randomUUID().toString().substring(0, 8);
        return switch (cat) {
            case "APTITUDE" -> """
                Create a 50-question campus placement aptitude test.
                Sections and counts:
                1. "Quantitative" (20): percentages, profit and loss, time-speed-distance, time and work, pipes,
                   ratio and mixtures, SI/CI, averages, ages, number system and remainders, permutations,
                   combinations, probability, data interpretation (small table described in text).
                2. "Logical" (15): number and letter series, coding-decoding, blood relations, directions,
                   seating arrangement (short), syllogisms, data sufficiency, clocks and calendars, puzzles.
                3. "Verbal" (15): short reading comprehension (2 questions share a 4-5 line passage repeated in
                   each question), error spotting, sentence correction, fill in the blanks, para jumbles,
                   synonyms/antonyms, idioms.
                """ + MCQ_RULES.formatted(seed);
            case "TECHNICAL" -> """
                Create a 50-question technical MCQ test for a campus placement online assessment.
                Sections and counts:
                1. "DSA" (14): complexity, arrays, strings, linked list, stack/queue, trees, graphs, hashing,
                   sorting and searching; include output prediction and "what is the time complexity" questions.
                2. "OOPs" (9): pillars, polymorphism, inheritance, abstract class vs interface, constructors,
                   static/final, Java/C++ output-based snippets.
                3. "DBMS" (9): normalization, ACID, transactions, indexing, keys, joins, SQL query output.
                4. "OS" (8): process vs thread, scheduling, deadlock, paging, memory management, synchronization.
                5. "CN" (5): OSI/TCP-IP, TCP vs UDP, HTTP, DNS, subnetting basics.
                6. "Programming output" (5): C/Java/Python snippets with tricky output or bug finding.
                """ + MCQ_RULES.formatted(seed);
            case "DSA" -> """
                Create 3 coding problems for a campus placement online assessment (90 minutes total), written in the
                exact style of HackerRank/CodeSignal tests used by Amazon, Microsoft, Atlassian, Goldman Sachs and TCS Digital.
                Problem 1: Easy (arrays/strings/hashing/two pointers). Problem 2: Medium (sliding window, binary search,
                stack, greedy, linked list, trees or basic DP). Problem 3: Medium-Hard (graphs, DP, heap, backtracking
                or advanced binary search). Use a short realistic story, standard stdin/stdout format, and tight
                constraints that force the intended complexity. Do not copy famous problems verbatim.
                Variation token: %s

                OUTPUT: return ONLY valid JSON (no markdown):
                {"problems":[{"id":1,"title":"","difficulty":"Easy|Medium|Hard","topic":"",
                "statement":"","inputFormat":"","outputFormat":"","constraints":"",
                "examples":[{"input":"","output":"","explanation":""}],
                "expectedComplexity":"e.g. O(n log n) time, O(n) space"}]}
                Provide 2 examples per problem and make sure every example output is correct.
                """.formatted(seed);
            default -> throw new IllegalArgumentException("Unknown category: " + cat);
        };
    }

    static String evaluate(JsonNode problem, String language, String code) {
        return """
            You are a strict online-judge for a campus placement coding test. You cannot execute code, so
            reason like a compiler and an interpreter: trace the code carefully.

            PROBLEM (JSON): %s
            LANGUAGE: %s
            SUBMITTED CODE:
            ```
            %s
            ```

            Steps: (1) check syntax and compile/runtime errors, (2) mentally create 8 hidden test cases:
            the examples, edge cases (min/max constraints, empty, duplicates, negatives) and 2 large inputs,
            (3) trace the code on each, (4) compare its time complexity against the constraints to detect TLE.
            Empty or placeholder code scores 0 with verdict "Incomplete".

            Scoring (0-100): 70 x passedTests/8 + 15 for meeting the expected complexity + 15 for code quality
            (naming, clarity, edge-case handling). Any wrong-answer case caps score at 85.

            Return ONLY valid JSON:
            {"verdict":"Accepted|Wrong Answer|Time Limit Exceeded|Compilation Error|Runtime Error|Incomplete",
            "passedTests":0,"totalTests":8,"score":0,
            "timeComplexity":"","spaceComplexity":"",
            "feedback":"<3-5 sentences: what is right, what is wrong, how to fix>",
            "failingCase":{"input":"","expected":"","actual":""} or null,
            "optimalApproach":"<short explanation of the best solution>"}
            """.formatted(problem.toString(), language, code);
    }
}
