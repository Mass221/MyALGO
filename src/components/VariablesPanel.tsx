import { describeType, formatValue, type VariableSnapshot } from '../engine';

interface VariablesPanelProps {
  variables: VariableSnapshot[];
  callStack: string[];
  activeLine: number | null;
  stepCount: number;
}

export function VariablesPanel({
  variables,
  callStack,
  activeLine,
  stepCount,
}: VariablesPanelProps) {
  return (
    <div className="panel variables-panel">
      <div className="panel-header">
        <span>Variables &amp; État</span>
        {activeLine !== null && <span className="badge">Ligne {activeLine}</span>}
      </div>
      <div className="variables-body">
        {callStack.length > 0 && (
          <div className="stack-section">
            <div className="section-label">Pile d'appels ({stepCount} étapes)</div>
            <div className="stack-pills">
              {callStack.map((fn, idx) => (
                <span key={`${fn}-${idx}`} className="stack-pill">
                  {fn}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="section-label">Variables ({variables.length})</div>
        {variables.length === 0 ? (
          <div className="empty-hint">
            Lancez ou déboguez l'algorithme pour inspecter les variables en direct.
          </div>
        ) : (
          <table className="vars-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Valeur</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {variables.map((v) => (
                <tr key={`${v.scope}-${v.name}`}>
                  <td className="var-name">
                    {v.name}
                    {v.isConst && <span className="const-tag">C</span>}
                  </td>
                  <td className="var-value">{formatValue(v.value, true)}</td>
                  <td className="var-type">{describeType(v.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
