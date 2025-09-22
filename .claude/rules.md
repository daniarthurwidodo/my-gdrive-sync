# Development Rules

## Code Style
- Use TypeScript for all new code
- Follow ESLint rules defined in eslint.config.js
- Use functional components in React
- Use hooks instead of class components
- Follow the established project structure:
  - `src/components/` for UI components
  - `src/lib/` for utility functions and services
  - `src/lib/services/` for backend-specific services
  - `src/lib/config/` for configuration files

## Component Development
- Create reusable components in the `src/components/` directory
- Use CSS modules or plain CSS files for styling
- Export components through index.ts files for easy importing
- Use TypeScript interfaces for component props

## Service Layer
- Implement service classes in the `src/lib/` directory
- Use the service layer to abstract complex logic
- Handle error cases gracefully with proper error messages
- Use TypeScript interfaces for API response types

## Testing
- **Do not run `npm start` yourself - let the user test the application**
- Write unit tests for new functionality
- Ensure existing tests pass before pushing changes
- Test application on multiple platforms when possible

## Git Workflow
- Create feature branches from main
- Use descriptive commit messages
- Squash commits when appropriate
- Ensure all tests pass before merging

## Security
- Never commit sensitive information (API keys, passwords, etc.)
- Use environment variables for configuration
- Validate all user inputs
- Follow OAuth2 best practices for authentication

## Dependencies
- Keep dependencies up to date
- Review security vulnerabilities regularly
- Prefer well-maintained, popular packages