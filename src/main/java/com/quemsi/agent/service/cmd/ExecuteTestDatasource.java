package com.quemsi.agent.service.cmd;

import java.sql.SQLException;

import org.springframework.beans.factory.annotation.Autowired;

import com.mongodb.MongoException;
import com.mongodb.MongoSecurityException;
import com.quemsi.agent.api.ApiManager;
import com.quemsi.agent.service.AgentBatchedLogger;
import com.quemsi.commons.util.LogMessage;
import com.quemsi.commons.util.StringUtils;
import com.quemsi.model.dto.DatasourcePermissionReport;
import com.quemsi.model.dto.agent.TestDatasource;
import com.quemsi.model.dto.agent.onapi.TestDatasourceResult;
import com.quemsi.model.flow.db.DataSourceFactory;

public class ExecuteTestDatasource {
    @Autowired
	private ApiManager apiManager;
    @Autowired
    private AgentBatchedLogger agentBatchedLogger;
    
    public void execute(TestDatasource cmd){
        TestDatasourceResult result = TestDatasourceResult.builder().agentId(cmd.getAgentId()).correlationId(cmd.getCorrelationId())
            .timeoutMilis(cmd.getTimeoutMilis())
            .build();
        try{
            String username = cmd.getDatasource().getUsername();
            String password = cmd.getDatasource().getPassword();
            boolean credentialsExists = true;
            if(cmd.getDatasource().isUseEnvVar()){
                String userValue = System.getenv(username);
                String passValue = System.getenv(password);
                if(StringUtils.isEmptyOrNull(userValue)){
                    result.setSuccess(false);
                    result.setMessage("missing-env-variable");
                    result.setErrorMessage("Environment variable " + username + " is missing, make sure you pass it to agent properly");
                    credentialsExists = false;
                } else if(StringUtils.isEmptyOrNull(passValue)){
                    result.setSuccess(false);
                    result.setMessage("missing-env-variable");
                    result.setErrorMessage("Environment variable " + username + " is missing, make sure you pass it to agent properly");
                    credentialsExists = false;
                } else {
                    username = userValue;
                    password = passValue;
                }
            }
            if(credentialsExists){
                DataSourceFactory factory = DataSourceFactory.create(cmd.getDatasource().getType());
                
                factory.setUrl(cmd.getDatasource().getUrl());
                factory.setDbName(cmd.getDatasource().getDbName());
                factory.setSchemas(cmd.getDatasource().getSchemas());
                factory.setUsername(username);
                factory.setPassword(password);
                factory.setReadOnly(cmd.getDatasource().isReadOnly());
                
                boolean reachable = factory.healthCheck();
                result.setSuccess(reachable);
                if(reachable){
                    result.setMessage("connection-succeded");
                    attachPermissions(factory, result);
                } else {
                    result.setMessage("connection-unreachable");
                }
            }
        } catch(SQLException sex){
            agentBatchedLogger.logError(null, null, LogMessage.error("datasource-test-failed", sex));
            result.setSuccess(false);
            result.setErrorCode(sex.getErrorCode());        
            result.setMessage("connection-test-failed");
            result.setErrorMessage(sex.getMessage());
        } catch(MongoSecurityException ex){
            agentBatchedLogger.logError(null, null, LogMessage.error("datasource-test-failed", ex));
            result.setSuccess(false);
            result.setErrorCode(ex.getCode());        
            result.setMessage("authentication-failed-mongodb");
            result.setErrorMessage(ex.getMessage());
        } catch(MongoException ex){
            agentBatchedLogger.logError(null, null, LogMessage.error("datasource-test-failed", ex));
            result.setSuccess(false);
            result.setErrorCode(ex.getCode());        
            result.setMessage("connection-test-failed-mongodb");
            result.setErrorMessage(ex.getMessage());
        }
        catch(Exception ex){
            result.setSuccess(false);   
            result.setMessage("connection-test-failed-no-code");
            result.setErrorMessage(ex.getMessage());
        }
        apiManager.send(result);
    }

    private void attachPermissions(DataSourceFactory factory, TestDatasourceResult result) {
        try {
            result.setPermissions(factory.inspectPermissions());
        } catch (Exception ex) {
            result.setPermissions(DatasourcePermissionReport.builder()
                    .note("Could not check permissions: " + ex.getMessage())
                    .build());
        }
    }
}
